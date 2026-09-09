import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl) throw new Error("SEAM_API_URL must point to the API started by gate-seams");

test("search, seller context, enquiry, offer acceptance, and sold conflict cross the public wire", async () => {
  expect((await json("/api/sellers")).data).toHaveLength(6);
  expect((await json("/api/listings?page=1")).pageInfo).toMatchObject({ total: 30, hasNext: true });
  expect((await json("/api/enquiries?page=1")).pageInfo.total).toBe(12);

  const search = await json("/api/listings?q=oak&category=furniture&minPrice=5000&maxPrice=30000&status=active&sort=price-asc&page=1");
  expect(search.pageInfo.total).toBeGreaterThan(0);
  const listing = search.data[0];
  expect((await json(`/api/sellers/${listing.sellerId}`)).data.ratingCount).toBeGreaterThan(0);

  const first = await json("/api/enquiries", { method: "POST", body: JSON.stringify({ listingId: listing.id, buyerName: "Leena Shah", buyerEmail: "leena@example.test", message: "Could I collect this on Saturday morning?", offerCents: listing.priceCents - 1000 }) }, 201);
  const second = await json("/api/enquiries", { method: "POST", body: JSON.stringify({ listingId: listing.id, buyerName: "Owen Park", buyerEmail: "owen@example.test", message: "I can collect this afternoon if that helps.", offerCents: listing.priceCents }) }, 201);
  expect(first.data.status).toBe("pending");
  expect((await json(`/api/enquiries/${first.data.id}/status`, { method: "PATCH", body: JSON.stringify({ status: "accepted", updatedAt: first.data.updatedAt }) })).data.status).toBe("accepted");
  expect((await json(`/api/listings/${listing.id}`)).data.status).toBe("sold");

  const conflict = await fetch(new URL(`/api/enquiries/${second.data.id}/status`, baseUrl), { method: "PATCH", headers: { "content-type": "application/json", "x-request-id": "seam-listing-sold" }, body: JSON.stringify({ status: "accepted", updatedAt: second.data.updatedAt }) });
  expect(conflict.status).toBe(409);
  expect(await conflict.json()).toEqual({ error: { code: "LISTING_SOLD", message: "This listing has already sold.", requestId: "seam-listing-sold" } });
  expect((await json(`/api/enquiries/${second.data.id}`)).data.status).toBe("pending");
});

async function json(path: string, init: RequestInit = {}, status = 200): Promise<any> {
  const response = await fetch(new URL(path, baseUrl), { ...init, headers: { accept: "application/json", ...(init.body ? { "content-type": "application/json" } : {}), ...init.headers } });
  expect(response.status).toBe(status);
  return response.json();
}
