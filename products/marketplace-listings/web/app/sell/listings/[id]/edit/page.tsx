import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { ListingEditor } from "@/features/marketplace/seller-console";
import { ServerApiError, serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; try { const listing = (await serverApi.getListing(id)).data; return <div className="space-y-7"><PageHeader eyebrow="Seller listing" title={`Edit ${listing.title}`} actions={<Button asChild variant="secondary"><Link href="/sell/listings">Back to listings</Link></Button>} /><ListingEditor listing={listing} /></div>; } catch (error) { if (error instanceof ServerApiError && (error.status === 400 || error.status === 404)) notFound(); throw error; } }
