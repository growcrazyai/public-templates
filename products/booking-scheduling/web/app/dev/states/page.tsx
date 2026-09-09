"use client";

import { useState } from "react";

import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { BookingTable } from "@/features/booking/booking-table";
import type { Booking } from "@/lib/api/client";

const fixture: Booking = {
  id: "69d000000000000000000001", serviceId: "69a000000000000000000001", serviceSlug: "planning-consultation", serviceName: "Planning consultation",
  customerName: "Ravi Menon", customerEmail: "ravi@example.test", status: "pending", startAt: "2026-09-07T10:00:00.000Z", endAt: "2026-09-07T10:45:00.000Z",
  reminderDueAt: "2026-09-06T10:00:00.000Z", createdAt: "2026-09-01T08:00:00.000Z", updatedAt: "2026-09-01T08:00:00.000Z",
};

const queryStates = ["InitialLoading", "Populated", "Empty", "FilteredEmpty", "RecoverableError", "Refreshing"] as const;
const mutationStates = ["Idle", "Submitting", "Success", "ValidationError", "ServerError", "Conflict"] as const;
const routeStates = ["NotFound", "ErrorBoundary"] as const;

export default function StateGalleryPage() {
  const [queryState, setQueryState] = useState<(typeof queryStates)[number]>("Populated");
  const [mutationState, setMutationState] = useState<(typeof mutationStates)[number]>("Idle");
  const [routeState, setRouteState] = useState<(typeof routeStates)[number]>("NotFound");

  return (
    <div className="space-y-10">
      <PageHeader eyebrow="Development route" title="State gallery" description="Deterministic specimens for every required query, mutation, and route state." />
      <Specimen title="Query states" options={queryStates} value={queryState} onChange={(value) => setQueryState(value as typeof queryState)}>
        <QuerySpecimen state={queryState} />
      </Specimen>
      <Specimen title="Mutation states" options={mutationStates} value={mutationState} onChange={(value) => setMutationState(value as typeof mutationState)}>
        <MutationSpecimen state={mutationState} />
      </Specimen>
      <Specimen title="Route states" options={routeStates} value={routeState} onChange={(value) => setRouteState(value as typeof routeState)}>
        {routeState === "NotFound" ? <RoutePanel eyebrow="Not found" title="That booking is no longer available" body="Return to the schedule and choose another booking." /> : <RoutePanel eyebrow="Page error" title="This page could not be loaded" body="Retry without losing the current application shell." retry />}
      </Specimen>
    </div>
  );
}

function Specimen({ title, options, value, onChange, children }: { title: string; options: readonly string[]; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return (
    <section className="space-y-4" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        <label className="flex items-center gap-3 text-sm font-medium">View state<select className="control" onChange={(event) => onChange(event.target.value)} value={value}>{options.map((option) => <option key={option}>{option}</option>)}</select></label>
      </div>
      <div className="rounded-xl border border-border bg-canvas p-4 md:p-6">{children}</div>
    </section>
  );
}

function QuerySpecimen({ state }: { state: (typeof queryStates)[number] }) {
  if (state === "InitialLoading") return <PageSkeleton />;
  if (state === "Empty") return <EmptyState />;
  if (state === "FilteredEmpty") return <EmptyState filtered />;
  if (state === "RecoverableError") return <ErrorState retry={() => undefined} />;
  return (
    <div className="space-y-4">
      {state === "Refreshing" ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="size-4 animate-spin" name="refresh" />Refreshing bookings</p> : null}
      <BookingTable result={{ data: [fixture], pageInfo: { page: 1, pageSize: 10, total: 1, hasNext: false } }} query={{ q: "", status: "", date: "", page: 1 }} />
    </div>
  );
}

function MutationSpecimen({ state }: { state: (typeof mutationStates)[number] }) {
  const copy = {
    Idle: ["Ready to confirm", "The action is available while this booking remains pending."],
    Submitting: ["Confirming booking", "The status action stays disabled while the request is pending."],
    Success: ["Booking confirmed", "A toast confirms the mutation and the schedule refreshes."],
    ValidationError: ["Check the booking details", "Field-level feedback points to the exact correction."],
    ServerError: ["The booking could not be updated", "Its current status remains visible for another attempt."],
    Conflict: ["A newer status exists", "Load the current booking before applying another status."],
  }[state];
  return (
    <div className="flex min-h-52 items-center justify-center">
      <div className="max-w-md rounded-xl border border-border bg-surface p-5 text-center">
        <Icon className="mx-auto size-6 text-accent-strong" name={state === "Success" ? "check" : state === "Submitting" ? "refresh" : "alert"} />
        <h3 className="mt-3 font-semibold">{copy[0]}</h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy[1]}</p>
        {state === "Submitting" ? <Button className="mt-4" disabled>Confirming booking</Button> : state === "Idle" ? <Button className="mt-4">Confirm booking</Button> : null}
      </div>
    </div>
  );
}

function RoutePanel({ eyebrow, title, body, retry = false }: { eyebrow: string; title: string; body: string; retry?: boolean }) {
  return (
    <div className="grid min-h-52 place-items-center text-center">
      <div className="max-w-md"><p className="text-xs font-bold uppercase tracking-widest text-accent-strong">{eyebrow}</p><h3 className="mt-3 text-2xl font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>{retry ? <Button className="mt-5" variant="secondary">Try again</Button> : null}</div>
    </div>
  );
}
