import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentEvent } from "./schema.js";
const fixtureKey = "local-fixture-key";
function sign(event: PaymentEvent) {
  return createHmac("sha256", fixtureKey)
    .update(JSON.stringify(event))
    .digest("hex");
}
export const fakePaymentProvider = {
  sign,
  verify(event: PaymentEvent, signature: string | undefined) {
    if (!signature) return false;
    const expected = sign(event);
    if (signature.length !== expected.length) return false;
    return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  },
};
