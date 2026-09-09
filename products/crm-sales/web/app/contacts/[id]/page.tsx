import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { ActivityTimeline } from "@/features/crm/activity-timeline";
import { ActivityComposer } from "@/features/crm/activity-composer";
import { ContactDetail } from "@/features/crm/record-detail";
import { ServerApiError, serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
export default async function ContactPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; try { const [contact, activities] = await Promise.all([serverApi.getContact(id), serverApi.listActivities({ recordType: "contact", recordId: id, sort: "occurred-desc", page: 1 })]); const deals = await serverApi.listDeals({ q: "", companyId: contact.data.companyId, sort: "value-desc", page: 1 }); return <div className="space-y-7"><PageHeader eyebrow="Contact detail" title="Relationship context" actions={<Button asChild variant="ghost"><Link href="/contacts">Back to contacts</Link></Button>} /><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"><ContactDetail contact={contact.data} deals={deals.data.filter((deal) => deal.contactId === id)} /><aside className="space-y-4"><ActivityComposer recordId={id} recordType="contact" /><ActivityTimeline activities={activities.data} /></aside></div></div>; } catch (error) { if (error instanceof ServerApiError && error.status === 404) notFound(); throw error; } }
