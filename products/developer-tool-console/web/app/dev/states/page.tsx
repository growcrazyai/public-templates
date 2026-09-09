"use client";

import { useState } from "react";

import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { ApiKey } from "@/lib/api/client";

const fixture: ApiKey = {
  id: "78a000000000000000000001",
  name: "Production read path",
  prefix: "sk_live_prod",
  scopes: ["profile:read", "usage:read"],
  status: "active",
  createdAt: "2026-07-18T10:00:00.000Z",
  lastUsedAt: "2026-09-03T08:42:00.000Z",
  rotatedAt: null,
  revokedAt: null,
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
        title="State gallery"
        description="Deterministic specimens for every required query, mutation, and route state."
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
            title="That credential is no longer available"
            body="Return to the key list and choose another credential."
          />
        ) : (
          <RoutePanel
            eyebrow="Page error"
            title="This console view could not be loaded"
            body="Retry without losing the current application shell."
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
    return <EmptyState action="Create a key" href="/keys" noun="API keys" />;
  if (state === "FilteredEmpty")
    return (
      <EmptyState
        action="View all usage"
        filtered
        href="/usage"
        noun="activity records"
      />
    );
  if (state === "RecoverableError")
    return <ErrorState retry={() => undefined} />;
  return (
    <div className="space-y-4">
      {state === "Refreshing" ? (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <Icon className="size-4 animate-spin" name="refresh" />
          Refreshing key activity
        </p>
      ) : null}
      <div className="border-border bg-surface flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">{fixture.name}</p>
          <code className="text-muted-foreground text-xs">
            {fixture.prefix}••••••••
          </code>
        </div>
        <div className="flex flex-wrap gap-2">
          {fixture.scopes.map((scope) => (
            <code
              className="bg-surface-raised rounded-full px-2 py-1 text-xs"
              key={scope}
            >
              {scope}
            </code>
          ))}
        </div>
        <span className="text-success text-sm">● Active</span>
      </div>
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
        <p className="font-semibold">Create API key</p>
        <p className="text-muted-foreground mt-2 text-sm">
          A named caller and explicit scopes are ready for input.
        </p>
        <Button className="mt-4">Create key</Button>
      </div>
    );
  const copy = {
    Submitting: [
      "Creating credential",
      "The action stays disabled while the secret is being issued.",
    ],
    Success: [
      "Secret ready once",
      "The reveal panel keeps the full value visible until it is deliberately dismissed.",
    ],
    ValidationError: [
      "Name and scope required",
      "Field feedback identifies the missing credential details.",
    ],
    ServerError: [
      "The key could not be created",
      "The entered name and scopes remain available for another attempt.",
    ],
    Conflict: [
      "Key already rotated",
      "The existing replacement stays valid and no second secret is issued.",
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
            Creating key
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
