import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { CreateRequestForm } from "@/features/requests/use-requests";

export default function NewRequestPage() {
  return <div className="mx-auto max-w-4xl space-y-7">
    <PageHeader eyebrow="Requests" title="Create a request" description="Capture the business reason, ownership, and approval route in one draft." actions={<Button asChild variant="ghost"><Link href="/requests"><Icon className="size-4" name="back" />Back to requests</Link></Button>} />
    <section className="rounded-xl border border-border bg-surface p-5 md:p-7"><CreateRequestForm /></section>
  </div>;
}
