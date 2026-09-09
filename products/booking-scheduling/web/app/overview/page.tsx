import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const [bookings, moreBookings, services] = await Promise.all([serverApi.listBookings({ sort: "start-asc", page: 1 }), serverApi.listBookings({ sort: "start-asc", page: 2 }), serverApi.listServices()]);
  const allBookings = [...bookings.data, ...moreBookings.data];
  const pending = allBookings.filter((booking) => booking.status === "pending").length;
  const confirmed = allBookings.filter((booking) => booking.status === "confirmed").length;
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Scheduling workspace" title="Keep every appointment in view" description="Public availability, booking requests, and operator decisions share one precise calendar." actions={<Button asChild><Link href="/book/planning-consultation"><Icon className="size-4" name="plus" />Share booking page</Link></Button>} />
      <section aria-label="Collection summary" className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Pending requests</p><p className="mt-3 text-3xl font-semibold">{pending}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Confirmed</p><p className="mt-3 text-3xl font-semibold">{confirmed}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Bookable services</p><p className="mt-3 text-3xl font-semibold">{services.data.length}</p></div>
      </section>
      <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Up next</p>
        <h2 className="mt-3 text-xl font-semibold">Upcoming appointments</h2>
        <div className="mt-5 divide-y divide-border">
          {bookings.data.filter((booking) => booking.status !== "cancelled").slice(0, 4).map((booking) => <Link className="flex min-h-14 items-center justify-between gap-4 py-3 hover:text-accent-strong" href={`/bookings/${booking.id}`} key={booking.id}><span className="min-w-0"><span className="block truncate font-medium">{booking.customerName} · {booking.serviceName}</span><span className="block text-sm text-muted-foreground">{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(booking.startAt))} UTC</span></span><Icon className="size-4 shrink-0" name="chevron" /></Link>)}
        </div>
      </section>
    </div>
  );
}
