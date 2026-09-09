import type { Db } from "mongodb";

import type { Invoice, Subscription, WebhookInput } from "./schema.js";

export type BillingEvent = WebhookInput & {
  disposition: "applied" | "out_of_order";
};
export type BillingFixture = {
  subscriptions: Subscription[];
  invoices: Invoice[];
  events: BillingEvent[];
};

export interface BillingRepository {
  getSubscription(organizationId: string): Promise<Subscription | null>;
  saveSubscription(subscription: Subscription): Promise<void>;
  listInvoices(organizationId: string): Promise<Invoice[]>;
  hasEvent(eventId: string): Promise<boolean>;
  applyEvent(event: WebhookInput): Promise<"applied" | "out_of_order">;
}

export function createMemoryBillingRepository(
  initial: BillingFixture,
): BillingRepository {
  const state = structuredClone(initial);
  return {
    async getSubscription(organizationId) {
      return structuredClone(
        state.subscriptions.find(
          (subscription) => subscription.organizationId === organizationId,
        ) ?? null,
      );
    },
    async saveSubscription(subscription) {
      const index = state.subscriptions.findIndex(
        (item) => item.organizationId === subscription.organizationId,
      );
      if (index === -1) state.subscriptions.push(structuredClone(subscription));
      else state.subscriptions[index] = structuredClone(subscription);
    },
    async listInvoices(organizationId) {
      return structuredClone(
        state.invoices.filter(
          (invoice) => invoice.organizationId === organizationId,
        ),
      );
    },
    async hasEvent(eventId) {
      return state.events.some((event) => event.eventId === eventId);
    },
    async applyEvent(event) {
      const subscription = state.subscriptions.find(
        (item) => item.organizationId === event.organizationId,
      );
      const disposition =
        subscription &&
        Date.parse(event.createdAt) <= Date.parse(subscription.lastEventAt)
          ? "out_of_order"
          : "applied";
      if (disposition === "applied") {
        if (subscription) {
          subscription.status = event.status;
          subscription.lastEventAt = event.createdAt;
        }
      }
      state.events.push({ ...structuredClone(event), disposition });
      return disposition;
    },
  };
}

export function createMongoBillingRepository(database: Db): BillingRepository {
  const subscriptions = database.collection<Subscription>("subscriptions");
  const invoices = database.collection<Invoice>("invoices");
  const events = database.collection<BillingEvent>("billing_events");
  return {
    async getSubscription(organizationId) {
      const subscription = await subscriptions.findOne({ organizationId });
      return subscription ? stripMongoId(subscription) : null;
    },
    async saveSubscription(subscription) {
      await subscriptions.replaceOne(
        { organizationId: subscription.organizationId },
        subscription,
        { upsert: true },
      );
    },
    async listInvoices(organizationId) {
      return (
        await invoices.find({ organizationId }).sort({ issuedAt: -1 }).toArray()
      ).map(stripMongoId);
    },
    async hasEvent(eventId) {
      return (await events.countDocuments({ eventId }, { limit: 1 })) === 1;
    },
    async applyEvent(event) {
      const current = await subscriptions.findOne({
        organizationId: event.organizationId,
      });
      const disposition =
        current &&
        Date.parse(event.createdAt) <= Date.parse(current.lastEventAt)
          ? "out_of_order"
          : "applied";
      if (disposition === "applied") {
        await subscriptions.updateOne(
          { organizationId: event.organizationId },
          { $set: { status: event.status, lastEventAt: event.createdAt } },
        );
      }
      await events.insertOne({ ...event, disposition } as BillingEvent & {
        _id?: never;
      });
      return disposition;
    },
  };
}

function stripMongoId<T>({
  _id: _ignored,
  ...value
}: T & { _id?: unknown }): T {
  return value as T;
}
