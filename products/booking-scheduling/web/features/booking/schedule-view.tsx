import Link from "next/link";

import type { Booking } from "@/lib/api/client";
import { formatTime, StatusBadge } from "./booking-table";

const days = Array.from({ length: 5 }, (_, index) => `2026-09-${String(14 + index).padStart(2, "0")}`);

export function ScheduleView({ bookings }: { bookings: Booking[] }) {
  return (
    <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-5">
      {days.map((date) => {
        const items = bookings.filter((item) => item.startAt.startsWith(date));
        return (
          <section className="min-h-64 bg-surface p-4" key={date}>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00.000Z`))}</p>
            <div className="mt-4 space-y-3">
              {items.length ? items.map((item) => (
                <Link className="block rounded-lg border border-border p-3 transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" href={`/bookings/${item.id}`} key={item.id}>
                  <span className="text-xs font-semibold text-accent-strong">{formatTime(item.startAt)}</span>
                  <span className="mt-1 block text-sm font-semibold">{item.customerName}</span>
                  <span className="mt-1 block truncate text-xs text-muted-foreground">{item.serviceName}</span>
                  <span className="mt-2 block"><StatusBadge status={item.status} /></span>
                </Link>
              )) : <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">Open day</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
