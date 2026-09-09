"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiClientError, type Booking, type BookingService, type Slot } from "@/lib/api/client";
import { formatTime } from "./booking-table";

const days = Array.from({ length: 14 }, (_, index) => `2026-09-${String(7 + index).padStart(2, "0")}`);
const steps = ["Service", "Day", "Time", "Details", "Confirmed"];

export function SlotPicker({ service, services = [service] }: { service: BookingService; services?: BookingService[] }) {
  const [date, setDate] = useState(days[0]!);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");

  const loadSlots = useCallback(async (targetDate: string, signal?: AbortSignal) => {
    setLoading(true); setError("");
    try { const result = await api.getSlots(service.slug, targetDate, signal); setSlots(result.data); }
    catch (caught) { if (!(caught instanceof DOMException && caught.name === "AbortError")) setError("Times could not be loaded. Try this day again."); }
    finally { setLoading(false); }
  }, [service.slug]);

  useEffect(() => { const controller = new AbortController(); void loadSlots(date, controller.signal); return () => controller.abort(); }, [date, loadSlots]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!slot) return;
    setSubmitting(true); setError("");
    try {
      const result = await api.createBooking({ serviceSlug: service.slug, startAt: slot.startAt, customerName: name, customerEmail: email, ...(notes.trim() ? { notes } : {}) });
      setBooking(result.data);
    } catch (caught) {
      if (caught instanceof ApiClientError && caught.status === 409) {
        setShowDetails(false); setSlot(null); await loadSlots(date); setError("That time was just booked. The available times have been refreshed.");
      } else if (caught instanceof ApiClientError && caught.fields) {
        setError(Object.values(caught.fields).flat()[0] ?? caught.message);
      } else setError("The booking could not be created. Your details are still here.");
    } finally { setSubmitting(false); }
  }

  const activeStep = booking ? 4 : showDetails ? 3 : slot ? 2 : 1;
  if (booking) return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-border bg-surface p-6 text-center md:p-10">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-accent text-accent-foreground"><Icon className="size-6" name="check" /></span>
      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-accent-strong">Booking received</p>
      <h1 className="mt-2 text-3xl font-semibold">You’re on the calendar</h1>
      <p className="mx-auto mt-3 max-w-lg leading-7 text-muted-foreground">Your {service.name.toLowerCase()} is pending confirmation for {friendlyDate(booking.startAt)} at {formatTime(booking.startAt)} UTC.</p>
      <dl className="mx-auto mt-7 grid max-w-md gap-px overflow-hidden rounded-xl border border-border bg-border text-left sm:grid-cols-2"><Summary label="Name" value={booking.customerName} /><Summary label="Email" value={booking.customerEmail} /></dl>
      <Button asChild className="mt-7" variant="secondary"><Link href={`/book/${service.slug}`}>Book another time</Link></Button>
    </section>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <ol aria-label="Booking progress" className="grid grid-cols-5 gap-1 border-b border-border pb-5">{steps.map((label, index) => <li className={`text-center text-xs font-semibold ${index <= activeStep ? "text-accent-strong" : "text-muted-foreground"}`} key={label}><span className={`mx-auto mb-2 grid size-7 place-items-center rounded-full ${index <= activeStep ? "bg-accent text-accent-foreground" : "bg-surface-raised"}`}>{index + 1}</span>{label}</li>)}</ol>
      <div className="mt-7 grid gap-7 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Choose a service</p><div className="mt-3 grid gap-2">{services.map((item) => <Link aria-current={item.slug === service.slug ? "page" : undefined} className={`rounded-lg border p-3 text-sm font-semibold ${item.slug === service.slug ? "border-accent bg-accent/10 text-accent-strong" : "border-border hover:bg-surface-raised"}`} href={`/book/${item.slug}`} key={item.id}>{item.name}<span className="mt-1 block text-xs font-normal text-muted-foreground">{item.durationMinutes} min</span></Link>)}</div><p className="mt-5 text-sm leading-6 text-muted-foreground">{service.description}</p>
          <div className="mt-5 grid gap-2 border-t border-border pt-4 text-sm"><p><strong>{service.durationMinutes} minutes</strong> together</p><p className="text-muted-foreground">{service.bufferMinutes}-minute reset between bookings</p><p className="text-muted-foreground">Timezone: {service.timezone}</p></div>
        </aside>
        <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
          {!showDetails ? <>
            <div><p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Choose a day</p><div className="mt-3 flex gap-2 overflow-x-auto pb-2">{days.map((item) => <button aria-pressed={date === item} className={`min-w-20 rounded-lg border px-3 py-2 text-sm font-semibold ${date === item ? "border-accent bg-accent text-accent-foreground" : "border-border hover:bg-surface-raised"}`} key={item} onClick={() => { setDate(item); setSlot(null); }}><span className="block text-xs font-normal">{weekday(item)}</span>{dayNumber(item)}</button>)}</div></div>
            <div className="mt-7"><p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Choose a time · UTC</p>{loading ? <div aria-label="Loading available times" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"><span className="h-11 animate-pulse rounded-lg bg-surface-raised" /><span className="h-11 animate-pulse rounded-lg bg-surface-raised" /><span className="h-11 animate-pulse rounded-lg bg-surface-raised" /></div> : slots.length ? <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{slots.map((item) => <button aria-pressed={slot?.startAt === item.startAt} className={`min-h-11 rounded-lg border px-3 text-sm font-semibold ${slot?.startAt === item.startAt ? "border-accent bg-accent text-accent-foreground" : "border-border hover:bg-surface-raised"}`} key={item.startAt} onClick={() => setSlot(item)}>{formatTime(item.startAt)}</button>)}</div> : <p className="mt-3 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">No times are open this day. Choose another day.</p>}</div>
            {error ? <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p> : null}
            <div className="mt-7 flex justify-end"><Button disabled={!slot} onClick={() => setShowDetails(true)}>Continue to details</Button></div>
          </> : <form onSubmit={(event) => void submit(event)}>
            <button className="text-sm font-semibold text-accent-strong" onClick={() => setShowDetails(false)} type="button">← Change time</button>
            <p className="mt-5 text-xs font-bold uppercase tracking-widest text-muted-foreground">Your details</p><h2 className="mt-2 text-xl font-semibold">{friendlyDate(slot!.startAt)} at {formatTime(slot!.startAt)} UTC</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2"><div className="field-stack"><label htmlFor="booking-name">Name</label><Input autoComplete="name" id="booking-name" minLength={2} onChange={(event) => setName(event.target.value)} required value={name} /></div><div className="field-stack"><label htmlFor="booking-email">Email</label><Input autoComplete="email" id="booking-email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></div><div className="field-stack sm:col-span-2"><label htmlFor="booking-notes">Anything we should know? <span className="font-normal text-muted-foreground">Optional</span></label><Textarea id="booking-notes" maxLength={1000} onChange={(event) => setNotes(event.target.value)} rows={4} value={notes} /></div></div>
            {error ? <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p> : null}
            <div className="mt-7 flex justify-end"><Button disabled={submitting} type="submit">{submitting ? "Holding your time" : "Request booking"}</Button></div>
          </form>}
        </section>
      </div>
    </div>
  );
}

function weekday(date: string) { return new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(new Date(`${date}T12:00:00.000Z`)); }
function dayNumber(date: string) { return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00.000Z`)); }
function friendlyDate(date: string) { return new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(date)); }
function Summary({ label, value }: { label: string; value: string }) { return <div className="bg-surface-raised p-4"><dt className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{label}</dt><dd className="mt-1 break-words font-medium">{value}</dd></div>; }
