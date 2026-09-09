import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ScheduleView } from "@/features/booking/schedule-view";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const [first, second] = await Promise.all([serverApi.listBookings({ sort: "start-asc", page: 1 }), serverApi.listBookings({ sort: "start-asc", page: 2 })]);
  return (
    <div className="space-y-7">
      <PageHeader eyebrow="September 14–18, 2026 · UTC" title="Schedule" description="A working-week view of pending, confirmed, completed, and cancelled appointments." actions={<Button asChild variant="secondary"><Link href="/settings/availability"><Icon className="size-4" name="clock" />Edit availability</Link></Button>} />
      <ScheduleView bookings={[...first.data, ...second.data]} />
    </div>
  );
}
