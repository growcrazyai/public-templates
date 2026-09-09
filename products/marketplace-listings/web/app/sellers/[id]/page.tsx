import { notFound } from "next/navigation";
import { SellerProfile } from "@/features/marketplace/seller-profile";
import { ServerApiError, serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function SellerPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; try { const seller = (await serverApi.getSeller(id)).data; const listings = (await serverApi.listListings({ sellerId: id, status: "active", page: 1 })).data; return <SellerProfile seller={seller} listings={listings} />; } catch (error) { if (error instanceof ServerApiError && (error.status === 400 || error.status === 404)) notFound(); throw error; } }
