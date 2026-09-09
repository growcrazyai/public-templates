import { AppError } from "../errors/app-error.js";
import { fakePaymentProvider } from "./fake-provider.js";
import type { OrderRepository } from "./repository.js";
import type { CreateCheckoutInput, ListOrdersQuery, PaymentEvent, UpdateOrderStatusInput } from "./schema.js";

export function createOrderService(repository: OrderRepository) {
  async function get(id: string) {
    const item = await repository.get(id);
    if (!item) throw new AppError(404, "ORDER_NOT_FOUND", "Order not found.");
    return item;
  }
  return {
    list: (query: unknown) => repository.list(query as ListOrdersQuery),
    customers: () => repository.customers(),
    get,
    checkout: (input: CreateCheckoutInput) => repository.checkout(input),
    async completeFakeCheckout(id: string) {
      await get(id);
      await repository.applyPayment({ eventId: `evt_fake_${id}`, createdAt: "2026-09-03T17:10:00.000Z", type: "payment.succeeded", orderId: id });
      return get(id);
    },
    async webhook(event: PaymentEvent, signature: string | undefined) {
      if (!fakePaymentProvider.verify(event, signature)) throw new AppError(401, "WEBHOOK_SIGNATURE_INVALID", "The webhook signature is invalid.");
      return { disposition: await repository.applyPayment(event) };
    },
    async updateStatus(id: string, input: UpdateOrderStatusInput) {
      const item = await repository.updateStatus(id, input);
      if (!item) throw new AppError(404, "ORDER_NOT_FOUND", "Order not found.");
      return item;
    },
  };
}
export type OrderService = ReturnType<typeof createOrderService>;
