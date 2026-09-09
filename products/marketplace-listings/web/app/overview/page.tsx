import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { money } from "@/features/marketplace/listing-grid";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
export default async function OverviewPage() {
  const [all, active, enquiries] = await Promise.all([serverApi.listListings({ page: 1 }), serverApi.listListings({ status: "active", page: 1 }), serverApi.listEnquiries({ status: "pending", page: 1 })]);
  return <div className="space-y-8"><PageHeader eyebrow="Second Shelf" title="Find the useful piece already in circulation" description="Six sellers describe wear, repairs, and collection details so buyers can decide with the facts in view." actions={<Button asChild><Link href="/listings"><Icon className="size-4" name="search" />Browse listings</Link></Button>} /><section className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3"><Metric label="Listings across all states" value={all.pageInfo.total} /><Metric label="Available now" value={active.pageInfo.total} /><Metric label="Offers waiting" value={enquiries.pageInfo.total} /></section><section className="rounded-xl border border-border bg-surface p-5 md:p-7"><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Recently listed</p><h2 className="mt-2 text-xl font-semibold">Active finds</h2></div><Link className="text-sm font-semibold text-accent-strong hover:underline" href="/listings">View all</Link></div><div className="mt-5 divide-y divide-border">{active.data.slice(0, 5).map((listing) => <Link className="flex min-h-14 items-center justify-between gap-4 py-3 hover:text-accent-strong" href={`/listings/${listing.id}`} key={listing.id}><span className="truncate font-medium">{listing.title}</span><span className="flex shrink-0 items-center gap-2 font-semibold">{money(listing.priceCents)}<Icon className="size-4" name="chevron" /></span></Link>)}</div></section></div>;
}
function Metric({ label, value }: { label: string; value: number }) { return <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-3 text-3xl font-semibold">{value}</p></div>; }
