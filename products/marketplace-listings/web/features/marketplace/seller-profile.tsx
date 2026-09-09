import Image from "next/image";
import type { Listing, Seller } from "@/lib/api/client";
import { ListingGrid } from "./listing-grid";

export function SellerProfile({ seller, listings }: { seller: Seller; listings: Listing[] }) {
  return <div className="space-y-8"><section className="grid gap-6 rounded-xl border border-border bg-surface p-6 sm:grid-cols-[7rem_1fr]"><Image alt={`Portrait mark for ${seller.name}`} className="size-28 rounded-xl bg-surface-raised object-cover" height={180} src={seller.imagePath} width={180} /><div><p className="text-xs font-bold uppercase tracking-widest text-accent-strong">@{seller.handle} · {seller.location}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{seller.name}</h1><p className="mt-3 max-w-2xl leading-7 text-muted-foreground">{seller.bio}</p><p className="mt-4 font-semibold">{seller.ratingAverage.toFixed(1)} / 5 from {seller.ratingCount} buyer ratings</p></div></section><section><h2 className="mb-5 text-xl font-semibold">Active listings</h2><ListingGrid listings={listings} pageInfo={{ page: 1, pageSize: 12, total: listings.length, hasNext: false }} query={{ q: "", category: "", minPrice: 0, maxPrice: 10_000, sort: "newest", page: 1 }} /></section></div>;
}
