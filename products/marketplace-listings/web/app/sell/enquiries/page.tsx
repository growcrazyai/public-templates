import { PageHeader } from "@/components/shell/page-header";
import { EnquiryConsole } from "@/features/marketplace/enquiry-console";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function SellerEnquiriesPage() { const result = await serverApi.listEnquiries({ sellerId: "75a000000000000000000001", page: 1 }); return <div className="space-y-7"><PageHeader eyebrow="Seller console" title="Enquiries and offers" description="Answer buyer questions and resolve offers against the current listing state." /><EnquiryConsole enquiries={result.data} /></div>; }
