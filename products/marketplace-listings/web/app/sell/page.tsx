import { SellerDashboard } from "@/features/marketplace/seller-console";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
const sellerId = "75a000000000000000000001";
export default async function SellPage() { const [seller, listings, enquiries] = await Promise.all([serverApi.getSeller(sellerId), serverApi.listListings({ sellerId, page: 1 }), serverApi.listEnquiries({ sellerId, status: "pending", page: 1 })]); return <SellerDashboard seller={seller.data} listings={listings.data} pendingEnquiries={enquiries.pageInfo.total} />; }
