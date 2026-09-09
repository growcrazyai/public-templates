"use client";

import { useState } from "react";

import { PageHeader } from "@/components/shell/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { Invoice } from "@/lib/api/client";

const fixture: Invoice = {
  id: "79b00000000000000000000d",
  number: "INV-2026-1013",
  clientId: "79a000000000000000000001",
  clientName: "Fieldwork Studio",
  status: "overdue",
  issuedAt: "2026-07-15T09:00:00.000Z",
  dueDate: "2026-08-19",
  lineItems: [
    {
      id: "line-13-1",
      description: "Discovery facilitation",
      quantity: 1,
      unitPriceCents: 65000,
      amountCents: 65000,
    },
  ],
  taxRateBps: 0,
  subtotalCents: 65000,
  taxCents: 0,
  totalCents: 65000,
  amountDueCents: 65000,
  createdAt: "2026-07-15T09:00:00.000Z",
  updatedAt: "2026-08-20T09:00:00.000Z",
};

const queryStates = [
  "InitialLoading",
  "Populated",
  "Empty",
  "FilteredEmpty",
  "RecoverableError",
  "Refreshing",
] as const;
const mutationStates = [
  "Idle",
  "Submitting",
  "Success",
  "ValidationError",
  "ServerError",
  "Conflict",
] as const;
const routeStates = ["NotFound", "ErrorBoundary"] as const;

export default function StateGalleryPage() {
  const [queryState, setQueryState] =
    useState<(typeof queryStates)[number]>("Populated");
  const [mutationState, setMutationState] =
    useState<(typeof mutationStates)[number]>("Idle");
  const [routeState, setRouteState] =
    useState<(typeof routeStates)[number]>("NotFound");

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Development route"
        title="Billing state gallery"
        description="Deterministic invoice specimens for every required query, mutation, and route state."
      />
      <Specimen
        title="Query states"
        options={queryStates}
        value={queryState}
        onChange={(value) => setQueryState(value as typeof queryState)}
      >
        <QuerySpecimen state={queryState} />
      </Specimen>
      <Specimen
        title="Mutation states"
        options={mutationStates}
        value={mutationState}
        onChange={(value) => setMutationState(value as typeof mutationState)}
      >
        <MutationSpecimen state={mutationState} />
      </Specimen>
      <Specimen
        title="Route states"
        options={routeStates}
        value={routeState}
        onChange={(value) => setRouteState(value as typeof routeState)}
      >
        {routeState === "NotFound" ? (
          <RoutePanel
            eyebrow="Not found"
            title="That invoice is not in the ledger"
            body="Return to invoices and choose another record."
          />
        ) : (
          <RoutePanel
            eyebrow="Page error"
            title="The invoice could not be loaded"
            body="Retry without losing the current billing workspace."
            retry
          />
        )}
      </Specimen>
    </div>
  );
}

function Specimen({
  title,
  options,
  value,
  onChange,
  children,
}: {
  title: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        <label className="flex items-center gap-3 text-sm font-medium">
          View state
          <select
            className="control"
            onChange={(event) => onChange(event.target.value)}
            value={value}
          >
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="border-border bg-canvas rounded-xl border p-4 md:p-6">
        {children}
      </div>
    </section>
  );
}

function QuerySpecimen({ state }: { state: (typeof queryStates)[number] }) {
  if (state === "InitialLoading") return <PageSkeleton />;
  if (state === "Empty")
    return (
      <EmptyState
        noun="invoices"
        collectionHref="/invoices"
        createHref="/invoices/new"
      />
    );
  if (state === "FilteredEmpty")
    return (
      <EmptyState
        noun="invoices"
        filtered
        collectionHref="/invoices"
        createHref="/invoices/new"
      />
    );
  if (state === "RecoverableError")
    return (
      <ErrorState
        title="Invoices could not be loaded"
        retry={() => undefined}
      />
    );
  return (
    <div className="space-y-4">
      {state === "Refreshing" ? (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <Icon className="size-4 animate-spin" name="refresh" />
          Refreshing invoices
        </p>
      ) : null}
      <article className="border-border bg-surface grid gap-3 rounded-xl border p-5 sm:grid-cols-[1fr_auto_auto]">
        <div>
          <p className="font-mono text-sm font-semibold">{fixture.number}</p>
          <p className="text-muted-foreground mt-1 text-sm">
            {fixture.clientName}
          </p>
        </div>
        <p className="text-destructive self-center font-semibold">
          {fixture.status}
        </p>
        <p className="self-center font-semibold">$650.00 due</p>
      </article>
    </div>
  );
}

function MutationSpecimen({
  state,
}: {
  state: (typeof mutationStates)[number];
}) {
  if (state === "Idle")
    return (
      <div className="border-border bg-surface rounded-xl border p-5">
        <p className="font-semibold">Draft INV-2026-1019</p>
        <p className="text-muted-foreground mt-2 text-sm">
          Ready to issue or edit without a network request in flight.
        </p>
        <Button className="mt-4">Issue invoice</Button>
      </div>
    );
  const copy = {
    Submitting: [
      "Reconciling payment",
      "The checkout action stays disabled while the signed event is applied.",
    ],
    Success: [
      "Payment reconciled",
      "The invoice balance is now zero and the payment appears in the ledger.",
    ],
    ValidationError: [
      "Check the invoice lines",
      "Every line needs a description, whole-number quantity, and non-negative rate.",
    ],
    ServerError: [
      "The payment could not be reconciled",
      "The pending checkout remains visible for another attempt.",
    ],
    Conflict: [
      "Paid invoice cannot be voided",
      "The reconciled payment remains attached and the invoice is unchanged.",
    ],
  }[state];
  return (
    <div className="flex min-h-52 items-center justify-center">
      <div className="border-border bg-surface max-w-md rounded-xl border p-5 text-center">
        <Icon
          className="text-accent-strong mx-auto size-6"
          name={
            state === "Success"
              ? "check"
              : state === "Submitting"
                ? "refresh"
                : "alert"
          }
        />
        <h3 className="mt-3 font-semibold">{copy[0]}</h3>
        <p className="text-muted-foreground mt-2 text-sm leading-6">
          {copy[1]}
        </p>
        {state === "Submitting" ? (
          <Button className="mt-4" disabled>
            Reconciling payment
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function RoutePanel({
  eyebrow,
  title,
  body,
  retry = false,
}: {
  eyebrow: string;
  title: string;
  body: string;
  retry?: boolean;
}) {
  return (
    <div className="grid min-h-52 place-items-center text-center">
      <div className="max-w-md">
        <p className="text-accent-strong text-xs font-bold tracking-widest uppercase">
          {eyebrow}
        </p>
        <h3 className="mt-3 text-2xl font-semibold">{title}</h3>
        <p className="text-muted-foreground mt-2 text-sm leading-6">{body}</p>
        {retry ? (
          <Button className="mt-5" variant="secondary">
            Try again
          </Button>
        ) : null}
      </div>
    </div>
  );
}
