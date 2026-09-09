import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryEnquiryRepository, createMemoryMarketplaceState } from "../src/enquiries/repository.js";
import { createMemoryListingRepository } from "../src/listings/repository.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { marketplaceFixture } from "../src/seed/marketplace-fixture.js";
import { notesFixture } from "../src/seed/notes-fixture.js";
import { createMemorySellerRepository } from "../src/sellers/repository.js";

function app() {
  const state = createMemoryMarketplaceState(marketplaceFixture);
  return createApp({
    notes: createMemoryNoteRepository(notesFixture),
    sellers: createMemorySellerRepository(state),
    listings: createMemoryListingRepository(state),
    enquiries: createMemoryEnquiryRepository(state),
  });
}

describe("marketplace HTTP interface", () => {
  it("seeds the required two-sided marketplace and activates listing pagination", async () => {
    const application = app();
    const sellers = await request(application).get("/api/sellers");
    const listings = await request(application).get("/api/listings?page=1");
    const enquiries = await request(application).get("/api/enquiries");

    expect(sellers.body.data).toHaveLength(6);
    expect(listings.body.pageInfo).toEqual({ page: 1, pageSize: 12, total: 30, hasNext: true });
    expect(enquiries.body.pageInfo.total).toBe(12);
    expect(new Set(listings.body.data.map((item: { status: string }) => item.status))).toContain("active");
    expect(new Set(marketplaceFixture.listings.map((item) => item.status))).toEqual(new Set(["draft", "active", "paused", "sold"]));
    expect(new Set(marketplaceFixture.enquiries.map((item) => item.status))).toEqual(new Set(["pending", "accepted", "rejected"]));
  });

  it("applies search, category, price, sort, and page through one query interface", async () => {
    const response = await request(app()).get("/api/listings?q=oak&category=furniture&minPrice=5000&maxPrice=30000&status=active&sort=price-asc&page=1");

    expect(response.status).toBe(200);
    expect(response.body.pageInfo.total).toBeGreaterThan(0);
    expect(response.body.data.every((item: { title: string; category: string; priceCents: number; status: string }) =>
      item.title.toLowerCase().includes("oak") && item.category === "furniture" && item.priceCents >= 5000 && item.priceCents <= 30000 && item.status === "active",
    )).toBe(true);
    expect(response.body.data.map((item: { priceCents: number }) => item.priceCents).toSorted((left: number, right: number) => left - right)).toEqual(response.body.data.map((item: { priceCents: number }) => item.priceCents));
  });

  it("creates two offers, accepts one atomically, and rejects acceptance after the listing is sold", async () => {
    const application = app();
    const listing = marketplaceFixture.listings.find((item) => item.status === "active")!;
    const first = await request(application).post("/api/enquiries").send({ listingId: listing.id, buyerName: "Leena Shah", buyerEmail: "leena@example.test", message: "Could I collect this on Saturday morning?", offerCents: listing.priceCents - 1000 });
    const second = await request(application).post("/api/enquiries").send({ listingId: listing.id, buyerName: "Owen Park", buyerEmail: "owen@example.test", message: "I can collect this afternoon.", offerCents: listing.priceCents });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const accepted = await request(application).patch(`/api/enquiries/${first.body.data.id}/status`).send({ status: "accepted", updatedAt: first.body.data.updatedAt });
    const alreadySold = await request(application)
      .patch(`/api/enquiries/${second.body.data.id}/status`)
      .set("x-request-id", "req-listing-sold")
      .send({ status: "accepted", updatedAt: second.body.data.updatedAt });

    expect(accepted.status).toBe(200);
    expect(accepted.body.data.status).toBe("accepted");
    expect(alreadySold.status).toBe(409);
    expect(alreadySold.body).toEqual({ error: { code: "LISTING_SOLD", message: "This listing has already sold.", requestId: "req-listing-sold" } });
    expect((await request(application).get(`/api/listings/${listing.id}`)).body.data.status).toBe("sold");
    expect((await request(application).get(`/api/enquiries/${second.body.data.id}`)).body.data.status).toBe("pending");
  });

  it("rejects a stale seller edit without overwriting the listing", async () => {
    const application = app();
    const listing = marketplaceFixture.listings[0]!;
    const input = { title: "Oak reading chair — restored", description: listing.description, category: listing.category, priceCents: listing.priceCents, status: listing.status, images: listing.images, updatedAt: listing.updatedAt };
    const first = await request(application).patch(`/api/listings/${listing.id}`).send(input);
    const stale = await request(application).patch(`/api/listings/${listing.id}`).set("x-request-id", "req-stale-listing").send({ ...input, title: "Old edit" });

    expect(first.status).toBe(200);
    expect(stale.status).toBe(409);
    expect(stale.body.error).toEqual({ code: "LISTING_CONFLICT", message: "This listing changed after you opened it. Load the current listing and try again.", requestId: "req-stale-listing" });
  });
});
