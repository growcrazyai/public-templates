"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { api, ApiClientError, type Booking } from "@/lib/api/client";
import { formatDate, formatTime, StatusBadge } from "./booking-table";

export function BookingDetail({ booking }: { booking: Booking }) {
  const [pending, setPending] = useState<Booking["status"] | null>(null);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const toast = useToast();

  async function update(status: Booking["status"]) {
    setPending(status); setError("");
    try {
      await api.updateBookingStatus(booking.id, { status, updatedAt: booking.updatedAt });
      toast({ title: status === "cancelled" ? "Booking cancelled" : `Booking ${status}`, description: "The operator schedule has been updated." });
      setConfirmingCancel(false); router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiClientError ? caught.message : "The booking could not be updated.");
    } finally { setPending(null); }
  }

  return (
    <>
      <article className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div><p className="text-sm text-muted-foreground">{booking.serviceName}</p><h2 className="mt-1 text-2xl font-semibold">{booking.customerName}</h2></div>
            <StatusBadge status={booking.status} />
          </div>
          <dl className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="Date" value={`${formatDate(booking.startAt)}, 2026`} />
            <Field label="Time" value={`${formatTime(booking.startAt)}–${formatTime(booking.endAt)} UTC`} />
            <Field label="Email" value={booking.customerEmail} />
            <Field label="Reminder due" value={`${formatDate(booking.reminderDueAt)} at ${formatTime(booking.reminderDueAt)}`} />
          </dl>
          <div className="mt-6 border-t border-border pt-5"><p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Notes</p><p className="mt-2 leading-7">{booking.notes || "No notes supplied."}</p></div>
          {error ? <p role="alert" className="mt-5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p> : null}
        </section>
        <aside className="rounded-xl border border-border bg-surface p-5">
          <h3 className="font-semibold">Booking actions</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Status changes appear in the schedule immediately.</p>
          <div className="mt-5 grid gap-2">
            {booking.status === "pending" ? <Button disabled={pending !== null} onClick={() => void update("confirmed")}>Confirm booking</Button> : null}
            {booking.status === "confirmed" ? <Button disabled={pending !== null} onClick={() => void update("completed")}>Mark completed</Button> : null}
            {booking.status === "pending" || booking.status === "confirmed" ? <Button disabled={pending !== null} onClick={() => setConfirmingCancel(true)} variant="destructive">Cancel booking</Button> : null}
            {booking.status === "cancelled" || booking.status === "completed" ? <p className="rounded-lg bg-surface-raised p-3 text-sm text-muted-foreground">This booking has no further status actions.</p> : null}
          </div>
        </aside>
      </article>
      <ConfirmDialog open={confirmingCancel} onOpenChange={setConfirmingCancel} title="Cancel this booking?" description="The time becomes available for someone else to book." confirmLabel="Cancel booking" pending={pending === "cancelled"} onConfirm={() => void update("cancelled")} />
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) { return <div><dt className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{label}</dt><dd className="mt-1 break-words font-medium">{value}</dd></div>; }
