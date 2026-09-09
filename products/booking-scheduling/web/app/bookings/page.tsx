import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { BookingTable, type BookingQuery } from "@/features/booking/booking-table";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
const statuses = new Set(["pending", "confirmed", "cancelled", "completed"]);

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const q = typeof raw.q === "string" ? raw.q.slice(0, 120) : "";
  const status = typeof raw.status === "string" && statuses.has(raw.status) ? raw.status : "";
  const date = typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : "";
  const candidate = typeof raw.page === "string" ? Number(raw.page) : 1;
  const page = Number.isInteger(candidate) && candidate > 0 ? candidate : 1;
  const query: BookingQuery = { q, status, date, page };
  const result = await serverApi.listBookings(query);
  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Operations" title="Bookings" description="Find customers, review requests, and move each appointment through its real status." actions={<Button asChild><Link href="/book/planning-consultation"><Icon className="size-4" name="plus" />Open booking page</Link></Button>} />
      <form className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-[minmax(12rem,1fr)_12rem_12rem_auto]" method="get">
        <label className="field-stack"><span>Search</span><input className="control" defaultValue={q} name="q" placeholder="Customer or email" /></label>
        <label className="field-stack"><span>Status</span><select className="control" defaultValue={status} name="status"><option value="">All statuses</option>{Array.from(statuses).map((item) => <option key={item} value={item}>{item[0]!.toUpperCase()}{item.slice(1)}</option>)}</select></label>
        <label className="field-stack"><span>Date</span><input className="control" defaultValue={date} name="date" type="date" /></label>
        <Button className="self-end" type="submit"><Icon className="size-4" name="search" />Apply</Button>
      </form>
      {result.data.length ? <BookingTable query={query} result={result} /> : <section className="rounded-xl border border-dashed border-border bg-surface p-10 text-center"><h2 className="text-xl font-semibold">No bookings match</h2><p className="mt-2 text-muted-foreground">Clear a filter or choose another date.</p><Button asChild className="mt-5" variant="secondary"><Link href="/bookings">Clear filters</Link></Button></section>}
    </div>
  );
}
