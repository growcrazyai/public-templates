import { PageHeader } from "@/components/shell/page-header";
import { SellerListings } from "@/features/marketplace/seller-console";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function SellerListingsPage() { const result = await serverApi.listListings({ sellerId: "75a000000000000000000001", page: 1 }); return <div className="space-y-7"><PageHeader eyebrow="Seller console" title="Your listings" description="Review draft, active, paused, and sold pieces in one inventory." /><SellerListings listings={result.data} /></div>; }
