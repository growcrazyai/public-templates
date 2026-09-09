import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RequestDetail } from "@/features/requests/request-detail";
import { ServerApiError, serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let envelope;
  try { envelope = await serverApi.getRequest(id); }
  catch (error) { if (error instanceof ServerApiError && error.status === 404) notFound(); throw error; }
  return <div className="space-y-7">
    <PageHeader eyebrow="Request detail" title="Review request" description="Apply the next valid action and keep every decision in the activity trail." actions={<Button asChild variant="ghost"><Link href="/requests"><Icon className="size-4" name="back" />Back to requests</Link></Button>} />
    <RequestDetail request={envelope.data} />
  </div>;
}
