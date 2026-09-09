import { createHmac } from "node:crypto";
import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl) throw new Error("SEAM_API_URL must point to the API started by gate-seams");

test("browse, cart, fake checkout, signed payment, inventory, and event idempotency cross the public wire", async () => {
  const catalog = await json("/api/products");
  expect(catalog.pageInfo.total).toBe(12);
  const product = catalog.data[0];
  const variant = product.variants[0];
  const before = variant.stock;
  await json("/api/cart/cart_demo/items", { method: "POST", body: JSON.stringify({ productId: product.id, variantId: variant.id, quantity: 2 }) });
  const cart = await json("/api/cart/cart_demo");
  expect(cart.data.subtotalCents).toBe(variant.priceCents * 2);
  const checkout = await json("/api/orders/checkout", { method: "POST", body: JSON.stringify({ cartId: "cart_demo", customerName: "Mira Patel", customerEmail: "mira@example.test" }) }, 201);
  expect(checkout.data.session).toMatchObject({ provider: "fake", state: "pending" });
  const event = { eventId: "evt_seam_paid", createdAt: "2026-09-03T17:10:00.000Z", type: "payment.succeeded", orderId: checkout.data.order.id };
  expect((await deliver(event)).data.disposition).toBe("applied");
  expect((await deliver(event)).data.disposition).toBe("duplicate");
  expect((await json(`/api/products/${product.slug}`)).data.variants[0].stock).toBe(before - 2);
  expect((await json(`/api/orders/${event.orderId}`)).data.status).toBe("paid");
});

test("a sold-out line rejects the entire payment transition with the canonical 409", async () => {
  const product = (await json("/api/products/commuter-pouch")).data;
  const variant = product.variants[1];
  await json("/api/cart/cart_conflict/items", { method: "POST", body: JSON.stringify({ productId: product.id, variantId: variant.id, quantity: 1 }) });
  const checkout = await json("/api/orders/checkout", { method: "POST", body: JSON.stringify({ cartId: "cart_conflict", customerName: "Jon Bell", customerEmail: "jon@example.test" }) }, 201);
  const update = { name: product.name, description: product.description, category: product.category, imagePath: product.imagePath, active: product.active, variants: product.variants.map((item: { id: string }) => item.id === variant.id ? { ...item, stock: 0 } : item), updatedAt: product.updatedAt };
  await json(`/api/products/${product.id}`, { method: "PATCH", body: JSON.stringify(update) });
  const event = { eventId: "evt_seam_stock", createdAt: "2026-09-03T17:20:00.000Z", type: "payment.succeeded", orderId: checkout.data.order.id };
  const response = await fetch(new URL("/api/orders/webhook", baseUrl), { method: "POST", headers: { "content-type": "application/json", "x-demo-signature": sign(event), "x-request-id": "seam-stock-conflict" }, body: JSON.stringify(event) });
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: { code: "STOCK_CONFLICT", message: `${product.name} sold out before payment completed.`, requestId: "seam-stock-conflict" } });
  expect((await json(`/api/orders/${event.orderId}`)).data.status).toBe("pending");
});

async function deliver(event: object) { return json("/api/orders/webhook", { method: "POST", headers: { "x-demo-signature": sign(event) }, body: JSON.stringify(event) }); }
function sign(value: object) { return createHmac("sha256", "local-fixture-key").update(JSON.stringify(value)).digest("hex"); }
async function json(path: string, init: RequestInit = {}, status = 200): Promise<any> { const response = await fetch(new URL(path, baseUrl), { ...init, headers: { accept: "application/json", ...(init.body ? { "content-type": "application/json" } : {}), ...init.headers } }); expect(response.status).toBe(status); return response.json(); }
