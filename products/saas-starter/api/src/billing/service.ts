import type { createAuthService } from "../auth/service.js";
import { AppError } from "../errors/app-error.js";
import { fakeBillingProvider } from "./fake-provider.js";
import type { BillingRepository } from "./repository.js";
import type { Plan, WebhookInput } from "./schema.js";

type AuthService = ReturnType<typeof createAuthService>;

export const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    monthlyPrice: 0,
    yearlyPrice: 0,
    seatLimit: 2,
    features: ["Shared notes", "Two seats"],
  },
  {
    id: "team",
    name: "Team",
    monthlyPrice: 1800,
    yearlyPrice: 18000,
    seatLimit: 10,
    features: ["Ten seats", "Team sharing", "Invoice history"],
  },
  {
    id: "scale",
    name: "Scale",
    monthlyPrice: 4800,
    yearlyPrice: 48000,
    seatLimit: 50,
    features: ["Fifty seats", "Usage controls", "Priority routing"],
  },
];

export function createBillingService(
  repository: BillingRepository,
  auth: AuthService,
) {
  async function organizationIdFor(userId: string) {
    const user = await auth.repository.findUserById(userId);
    if (!user?.activeOrganizationId)
      throw new AppError(
        409,
        "ORGANIZATION_REQUIRED",
        "Choose an organization first.",
      );
    return user.activeOrganizationId;
  }
  async function subscriptionFor(userId: string) {
    const subscription = await repository.getSubscription(
      await organizationIdFor(userId),
    );
    if (!subscription)
      throw new AppError(
        404,
        "SUBSCRIPTION_NOT_FOUND",
        "Subscription not found.",
      );
    return subscription;
  }
  return {
    plans: () => plans,
    async provisionOrganization(organizationId: string) {
      const now = new Date().toISOString();
      await repository.saveSubscription({
        organizationId,
        planId: "free",
        status: "free",
        interval: "monthly",
        renewsAt: null,
        usage: { seats: 1, seatLimit: 2 },
        lastEventAt: now,
      });
    },
    subscription: subscriptionFor,
    invoices: async (userId: string) =>
      repository.listInvoices(await organizationIdFor(userId)),
    async entitlement(userId: string, key: string) {
      const subscription = await subscriptionFor(userId);
      const paid =
        subscription.status === "active" || subscription.status === "trialing";
      const planAllows =
        key === "team-sharing"
          ? subscription.planId !== "free"
          : subscription.planId === "scale";
      return { key, allowed: paid && planAllows };
    },
    async checkout(userId: string, planId: string, interval: string) {
      await organizationIdFor(userId);
      if (!plans.some((plan) => plan.id === planId))
        throw new AppError(400, "PLAN_INVALID", "Choose an available plan.");
      return fakeBillingProvider.checkout(planId, interval);
    },
    async portal(userId: string) {
      await organizationIdFor(userId);
      return fakeBillingProvider.portal();
    },
    async webhook(event: WebhookInput, signature: string | undefined) {
      if (!fakeBillingProvider.verify(event, signature)) {
        throw new AppError(
          401,
          "WEBHOOK_SIGNATURE_INVALID",
          "The webhook signature is invalid.",
        );
      }
      if (await repository.hasEvent(event.eventId))
        return { disposition: "duplicate" as const };
      return { disposition: await repository.applyEvent(event) };
    },
    repository,
  };
}
