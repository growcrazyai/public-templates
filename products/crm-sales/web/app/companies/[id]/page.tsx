import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { ActivityTimeline } from "@/features/crm/activity-timeline";
import { ActivityComposer } from "@/features/crm/activity-composer";
import { CompanyDetail } from "@/features/crm/record-detail";
import { ServerApiError, serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; try { const [company, contacts, deals, activities] = await Promise.all([serverApi.getCompany(id), serverApi.listContacts({ q: "", companyId: id, sort: "name-asc", page: 1 }), serverApi.listDeals({ q: "", companyId: id, sort: "value-desc", page: 1 }), serverApi.listActivities({ recordType: "company", recordId: id, sort: "occurred-desc", page: 1 })]); return <div className="space-y-7"><PageHeader eyebrow="Company detail" title="Account context" actions={<Button asChild variant="ghost"><Link href="/companies">Back to companies</Link></Button>} /><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"><CompanyDetail company={company.data} contacts={contacts.data} deals={deals.data} /><aside className="space-y-4"><ActivityComposer recordId={id} recordType="company" /><ActivityTimeline activities={activities.data} /></aside></div></div>; } catch (error) { if (error instanceof ServerApiError && error.status === 404) notFound(); throw error; } }
