import { notFound } from "next/navigation";
import { ListingDetail } from "@/features/marketplace/listing-detail";
import { ServerApiError, serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; try { const listing = (await serverApi.getListing(id)).data; const seller = (await serverApi.getSeller(listing.sellerId)).data; return <ListingDetail listing={listing} seller={seller} />; } catch (error) { if (error instanceof ServerApiError && (error.status === 400 || error.status === 404)) notFound(); throw error; } }
