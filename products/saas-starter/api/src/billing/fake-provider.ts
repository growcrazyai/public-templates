import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const fixtureSigningKey = "local-fixture-key";

export const fakeBillingProvider = {
  checkout(planId: string, interval: string) {
    const session = randomBytes(10).toString("hex");
    return {
      provider: "fake" as const,
      state: "pending" as const,
      url: `/checkout/success?session=${session}&plan=${planId}&interval=${interval}`,
    };
  },
  portal() {
    return {
      provider: "fake" as const,
      url: "/settings/billing?portal=returned",
    };
  },
  verify(payload: unknown, signature: string | undefined) {
    if (!signature) return false;
    const expected = createHmac("sha256", fixtureSigningKey)
      .update(JSON.stringify(payload))
      .digest();
    const actual = Buffer.from(signature, "hex");
    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  },
};
