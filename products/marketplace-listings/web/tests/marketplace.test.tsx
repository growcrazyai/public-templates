import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import { ListingDetail } from "@/features/marketplace/listing-detail";
import { ListingGrid } from "@/features/marketplace/listing-grid";
import type { Listing, Seller } from "@/lib/api/client";

const listing: Listing = { id: "75b000000000000000000001", sellerId: "75a000000000000000000001", title: "Oak reading chair", description: "A low oak chair with a newly woven rush seat; two old peg repairs are visible under the arms.", category: "furniture", priceCents: 18900, status: "active", images: [{ path: "/listings/furniture.svg", alt: "Oak reading chair photographed against a plain workshop wall" }], createdAt: "2026-08-01T10:00:00.000Z", updatedAt: "2026-09-01T10:00:00.000Z" };
const seller: Seller = { id: listing.sellerId, name: "Mara Wood", handle: "mara-restores", bio: "Restored chairs, stools, and small tables chosen for sound joinery.", location: "Bristol", imagePath: "/listings/seller-1.svg", ratingAverage: 4.9, ratingCount: 38, joinedAt: "2025-01-12T09:00:00.000Z" };

afterEach(() => vi.unstubAllGlobals());

describe("marketplace", () => {
  it("preserves the complete search state in page navigation", () => {
    const query = { q: "oak", category: "furniture", minPrice: 50, maxPrice: 300, sort: "price-asc" as const, page: 1 };
    render(<ListingGrid pageInfo={{ page: 1, pageSize: 12, total: 13, hasNext: true }} listings={[listing]} query={query} />);
    expect(screen.getByLabelText("Search")).toHaveValue("oak");
    expect(screen.getByLabelText("Category")).toHaveValue("furniture");
    expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute("href", "/listings?q=oak&category=furniture&minPrice=50&maxPrice=300&sort=price-asc&page=2");
  });

  it("submits an offer and reports success without hiding the listing", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { id: "75d000000000000000000001", listingId: listing.id, sellerId: seller.id, listingTitle: listing.title, buyerName: "Leena Shah", buyerEmail: "leena@example.test", message: "Could I collect this on Saturday morning?", offerCents: 17500, status: "pending", createdAt: "2026-09-03T15:00:00.000Z", updatedAt: "2026-09-03T15:00:00.000Z" } }), { status: 201, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetch);
    render(<ToastProvider><ListingDetail listing={listing} seller={seller} /></ToastProvider>);
    await userEvent.type(screen.getByLabelText("Your name"), "Leena Shah");
    await userEvent.type(screen.getByLabelText("Email"), "leena@example.test");
    await userEvent.type(screen.getByLabelText("Message"), "Could I collect this on Saturday morning?");
    await userEvent.clear(screen.getByLabelText("Offer in pounds"));
    await userEvent.type(screen.getByLabelText("Offer in pounds"), "175");
    await userEvent.click(screen.getByRole("button", { name: "Send enquiry" }));
    expect(await screen.findByText("Enquiry sent")).toBeVisible();
    expect(fetch).toHaveBeenCalledWith("/api/enquiries", expect.objectContaining({ method: "POST", body: expect.stringContaining("17500") }));
    expect(screen.getByRole("heading", { name: listing.title })).toBeVisible();
  });

  it("keeps the enquiry form mounted when the listing becomes unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: "LISTING_UNAVAILABLE", message: "This listing is not accepting enquiries.", requestId: "req-unavailable" } }), { status: 409, headers: { "content-type": "application/json" } })));
    render(<ToastProvider><ListingDetail listing={listing} seller={seller} /></ToastProvider>);
    await userEvent.type(screen.getByLabelText("Your name"), "Leena Shah");
    await userEvent.type(screen.getByLabelText("Email"), "leena@example.test");
    await userEvent.type(screen.getByLabelText("Message"), "Could I collect this on Saturday morning?");
    await userEvent.click(screen.getByRole("button", { name: "Send enquiry" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("not accepting enquiries");
    expect(screen.getByLabelText("Message")).toHaveValue("Could I collect this on Saturday morning?");
  });
});
