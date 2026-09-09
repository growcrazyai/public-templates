import { createHmac, timingSafeEqual } from "node:crypto"; import type { PaymentEvent } from "./schema.js";
const fixtureKey="local-fixture-key";
export const fakePaymentProvider={verify(event:PaymentEvent,signature:string|undefined){if(!signature)return false;const expected=createHmac("sha256",fixtureKey).update(JSON.stringify(event)).digest("hex");if(signature.length!==expected.length)return false;return timingSafeEqual(Buffer.from(signature),Buffer.from(expected));}};
