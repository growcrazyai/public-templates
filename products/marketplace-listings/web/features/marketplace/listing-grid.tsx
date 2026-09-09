import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { Listing, ListingQuery } from "@/lib/api/client";

const categories = ["furniture", "lighting", "audio", "outdoors", "studio"] as const;

export function money(cents: number) { return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(cents / 100); }

export function ListingGrid({ listings, pageInfo, query }: { listings: Listing[]; pageInfo: { page: number; pageSize: number; total: number; hasNext: boolean }; query: ListingQuery }) {
  const pageHref = (page: number) => `/listings?${new URLSearchParams({ q: query.q, category: query.category, minPrice: String(query.minPrice), maxPrice: String(query.maxPrice), sort: query.sort, page: String(page) }).toString()}`;
  return <div className="space-y-6">
    <form className="grid gap-3 rounded-xl border border-border bg-surface p-4 lg:grid-cols-[minmax(12rem,1fr)_11rem_8rem_8rem_10rem_auto]">
      <label className="field-stack"><span>Search</span><input aria-label="Search" className="control" defaultValue={query.q} name="q" placeholder="Oak, lamp, recorder…" /></label>
      <label className="field-stack"><span>Category</span><select aria-label="Category" className="control" defaultValue={query.category} name="category"><option value="">All categories</option>{categories.map((category) => <option key={category} value={category}>{category[0]!.toUpperCase() + category.slice(1)}</option>)}</select></label>
      <label className="field-stack"><span>Min price</span><input aria-label="Minimum price" className="control" defaultValue={query.minPrice || ""} min="0" name="minPrice" placeholder="0" type="number" /></label>
      <label className="field-stack"><span>Max price</span><input aria-label="Maximum price" className="control" defaultValue={query.maxPrice === 10_000 ? "" : query.maxPrice} min="1" name="maxPrice" placeholder="No limit" type="number" /></label>
      <label className="field-stack"><span>Sort</span><select className="control" defaultValue={query.sort} name="sort"><option value="newest">Newest</option><option value="price-asc">Price: low first</option><option value="price-desc">Price: high first</option></select></label>
      <Button className="self-end">Apply</Button>
    </form>
    {listings.length ? <><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{listings.map((listing) => <article className="overflow-hidden rounded-xl border border-border bg-surface" key={listing.id}><Link href={`/listings/${listing.id}`}><Image alt={listing.images[0]!.alt} className="aspect-[4/3] w-full bg-surface-raised object-cover" height={420} src={listing.images[0]!.path} width={560} /><div className="p-5"><div className="flex items-start justify-between gap-4"><h2 className="font-semibold">{listing.title}</h2><strong>{money(listing.priceCents)}</strong></div><p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{listing.description}</p><p className="mt-4 text-xs font-bold uppercase tracking-widest text-accent-strong">{listing.category}</p></div></Link></article>)}</div><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{pageInfo.total} active listings</p><div className="flex gap-2">{pageInfo.page > 1 ? <Button asChild variant="secondary"><Link aria-label="Previous page" href={pageHref(pageInfo.page - 1)}>Previous</Link></Button> : null}{pageInfo.hasNext ? <Button asChild variant="secondary"><Link aria-label="Next page" href={pageHref(pageInfo.page + 1)}>Next</Link></Button> : null}</div></div></> : <section className="rounded-xl border border-dashed border-border p-10 text-center"><h2 className="text-xl font-semibold">No listings match</h2><p className="mt-2 text-sm text-muted-foreground">Remove a filter or try a broader search.</p><Button asChild className="mt-5" variant="secondary"><Link href="/listings">Clear filters</Link></Button></section>}
  </div>;
}
