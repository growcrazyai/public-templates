import Link from "next/link";

import type { Booking, BookingsPage } from "@/lib/api/client";

export type BookingQuery = { q: string; status: string; date: string; page: number };

const statusTone: Record<Booking["status"], string> = {
  pending: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  confirmed: "bg-accent/10 text-accent-strong",
  cancelled: "bg-surface-raised text-muted-foreground",
  completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

export function bookingHref(query: BookingQuery, page: number) {
  const params = new URLSearchParams({ q: query.q, status: query.status, date: query.date, page: String(page) });
  return `/bookings?${params.toString()}`;
}

export function StatusBadge({ status }: { status: Booking["status"] }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusTone[status]}`}>{status}</span>;
}

export function BookingTable({ result, query }: { result: BookingsPage; query: BookingQuery }) {
  return (
    <section aria-labelledby="booking-count" className="space-y-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <p id="booking-count">{result.pageInfo.total} bookings</p>
        <p>Page {result.pageInfo.page} of {Math.max(1, Math.ceil(result.pageInfo.total / result.pageInfo.pageSize))}</p>
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="hidden grid-cols-[8rem_minmax(0,1.2fr)_minmax(0,1fr)_8rem] gap-4 border-b border-border px-5 py-3 text-xs font-semibold text-muted-foreground md:grid">
          <span>Time · UTC</span><span>Customer</span><span>Service</span><span>Status</span>
        </div>
        <div className="divide-y divide-border">
          {result.data.map((booking) => (
            <Link className="grid gap-2 px-4 py-4 transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus md:grid-cols-[8rem_minmax(0,1.2fr)_minmax(0,1fr)_8rem] md:items-center md:gap-4 md:px-5" href={`/bookings/${booking.id}`} key={booking.id}>
              <time className="text-sm font-semibold" dateTime={booking.startAt}>{formatDate(booking.startAt)}<span className="block font-normal text-muted-foreground">{formatTime(booking.startAt)}</span></time>
              <span className="min-w-0"><span className="block truncate font-semibold">{booking.customerName}</span><span className="block truncate text-sm text-muted-foreground">{booking.customerEmail}</span></span>
              <span className="text-sm">{booking.serviceName}</span>
              <StatusBadge status={booking.status} />
            </Link>
          ))}
        </div>
      </div>
      <nav aria-label="Booking pages" className="flex justify-end gap-2">
        {result.pageInfo.page > 1 ? <Link className="button-secondary" href={bookingHref(query, result.pageInfo.page - 1)}>Previous page</Link> : null}
        {result.pageInfo.hasNext ? <Link className="button-secondary" href={bookingHref(query, result.pageInfo.page + 1)}>Next page</Link> : null}
      </nav>
    </section>
  );
}

export function formatDate(value: string) { return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(value)); }
export function formatTime(value: string) { return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(value)); }
