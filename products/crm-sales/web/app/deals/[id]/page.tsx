import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { ActivityTimeline } from "@/features/crm/activity-timeline";
import { ActivityComposer } from "@/features/crm/activity-composer";
import { DealDetail } from "@/features/crm/deal-detail";
import { ServerApiError, serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
export default async function DealPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; try { const [deal, activities] = await Promise.all([serverApi.getDeal(id), serverApi.listActivities({ recordType: "deal", recordId: id, sort: "occurred-desc", page: 1 })]); return <div className="space-y-7"><PageHeader eyebrow="Deal detail" title="Progress opportunity" actions={<Button asChild variant="ghost"><Link href="/deals">Back to deals</Link></Button>} /><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"><DealDetail deal={deal.data} /><aside className="space-y-4"><ActivityComposer recordId={id} recordType="deal" /><ActivityTimeline activities={activities.data} title="Deal activity" /></aside></div></div>; } catch (error) { if (error instanceof ServerApiError && error.status === 404) notFound(); throw error; } }
