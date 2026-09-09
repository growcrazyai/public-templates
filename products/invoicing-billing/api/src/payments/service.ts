import { AppError } from "../errors/app-error.js";
import { fakePaymentProvider } from "./fake-provider.js";
import type { PaymentRepository } from "./repository.js";
import type { CreateCheckoutInput, PaymentEvent } from "./schema.js";
export function createPaymentService(repository: PaymentRepository) {
  async function applySigned(
    event: PaymentEvent,
    signature: string | undefined,
  ) {
    if (!fakePaymentProvider.verify(event, signature))
      throw new AppError(
        401,
        "WEBHOOK_SIGNATURE_INVALID",
        "The payment event signature is invalid.",
      );
    return { disposition: await repository.apply(event) };
  }

  return {
    async list() {
      const data = await repository.list();
      return {
        data,
        pageInfo: {
          page: 1,
          pageSize: data.length,
          total: data.length,
          hasNext: false,
        },
      };
    },
    checkout(input: CreateCheckoutInput) {
      return repository.checkout(input);
    },
    webhook(event: PaymentEvent, signature: string | undefined) {
      return applySigned(event, signature);
    },
    async fakeComplete(id: string) {
      const session = await repository.session(id);
      if (!session)
        throw new AppError(
          404,
          "CHECKOUT_NOT_FOUND",
          "Checkout session not found.",
        );
      const event: PaymentEvent = {
        eventId: `evt_fake_${Date.now()}`,
        createdAt: new Date().toISOString(),
        type: "payment.succeeded",
        sessionId: session.id,
        invoiceId: session.invoiceId,
        amountCents: session.amountCents,
      };
      return applySigned(event, fakePaymentProvider.sign(event));
    },
  };
}
export type PaymentService = ReturnType<typeof createPaymentService>;
