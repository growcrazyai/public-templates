"use client";

import { useState } from "react";

import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { NoteForm } from "@/features/notes/note-form";
import { NotesTable } from "@/features/notes/notes-table";
import { SubscriptionStatus, UsageBar } from "@/features/billing/billing";
import type { Note, Subscription } from "@/lib/api/client";

const fixture: Note = {
  id: "68b815cc0000000000000001",
  title: "Release readiness notes",
  body: "Confirm the final checks and keep the rollback path visible.",
  pinned: true,
  createdAt: "2026-09-01T09:00:00.000Z",
  updatedAt: "2026-09-03T08:45:00.000Z",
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
const authStates = [
  "Guest",
  "Verified",
  "Unverified",
  "Disabled",
  "BadCredentials",
  "Submitting",
  "ExpiredToken",
  "ResendCooldown",
  "SessionExpired",
] as const;
const subscriptionStates = [
  "free",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "incomplete",
] as const satisfies readonly Subscription["status"][];

export default function StateGalleryPage() {
  const [queryState, setQueryState] =
    useState<(typeof queryStates)[number]>("Populated");
  const [mutationState, setMutationState] =
    useState<(typeof mutationStates)[number]>("Idle");
  const [routeState, setRouteState] =
    useState<(typeof routeStates)[number]>("NotFound");
  const [authState, setAuthState] =
    useState<(typeof authStates)[number]>("Guest");
  const [subscriptionState, setSubscriptionState] =
    useState<(typeof subscriptionStates)[number]>("active");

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
            title="That note is no longer available"
            body="Return to the collection and choose another note."
          />
        ) : (
          <RoutePanel
            eyebrow="Page error"
            title="This page could not be loaded"
            body="Retry without losing the current application shell."
            retry
          />
        )}
      </Specimen>
      <Specimen
        title="Authentication states"
        options={authStates}
        value={authState}
        onChange={(value) => setAuthState(value as typeof authState)}
      >
        <AuthSpecimen state={authState} />
      </Specimen>
      <Specimen
        title="Subscription states"
        options={subscriptionStates}
        value={subscriptionState}
        onChange={(value) =>
          setSubscriptionState(value as typeof subscriptionState)
        }
      >
        <SubscriptionSpecimen status={subscriptionState} />
      </Specimen>
    </div>
  );
}

function AuthSpecimen({ state }: { state: (typeof authStates)[number] }) {
  const copy = {
    Guest: [
      "Signed-out visitor",
      "Public pricing and account entry points remain available.",
    ],
    Verified: [
      "Verified account",
      "Workspace, invitation, and billing actions are unlocked.",
    ],
    Unverified: [
      "Email not verified",
      "Sign-in pauses until the address is confirmed.",
    ],
    Disabled: [
      "Account disabled",
      "Access is refused without revealing private account details.",
    ],
    BadCredentials: [
      "Email or password is incorrect",
      "One neutral message covers both credential fields.",
    ],
    Submitting: [
      "Signing in",
      "The primary action is disabled while the session is created.",
    ],
    ExpiredToken: [
      "This link has expired",
      "Request a new single-use verification or reset token.",
    ],
    ResendCooldown: [
      "Try again in a minute",
      "Resend is rate-limited while the existing delivery remains valid.",
    ],
    SessionExpired: [
      "Your session expired",
      "Sign in again before returning to protected workspace data.",
    ],
  }[state];
  return (
    <div className="grid min-h-44 place-items-center">
      <div className="max-w-md text-center">
        <Icon
          className={`mx-auto size-6 ${state === "Verified" ? "text-success" : "text-accent-strong"}`}
          name={
            state === "Verified"
              ? "check"
              : state === "Submitting"
                ? "refresh"
                : "user"
          }
        />
        <h3 className="mt-3 text-lg font-semibold">{copy[0]}</h3>
        <p className="text-muted-foreground mt-2 text-sm leading-6">
          {copy[1]}
        </p>
        {state === "Submitting" ? (
          <Button className="mt-4" disabled>
            Signing in
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function SubscriptionSpecimen({ status }: { status: Subscription["status"] }) {
  const subscription: Subscription = {
    organizationId: "65b000000000000000000001",
    planId: status === "free" ? "free" : "team",
    status,
    interval: "monthly",
    renewsAt:
      status === "canceled"
        ? "2026-09-30T00:00:00.000Z"
        : status === "free"
          ? null
          : "2026-10-03T00:00:00.000Z",
    usage: {
      seats: status === "free" ? 2 : 4,
      seatLimit: status === "free" ? 2 : 10,
    },
    lastEventAt: "2026-09-03T09:00:00.000Z",
  };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <SubscriptionStatus subscription={subscription} />
      <section className="border-border bg-surface rounded-xl border p-5">
        <UsageBar
          used={subscription.usage.seats}
          limit={subscription.usage.seatLimit}
        />
      </section>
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
  if (state === "Empty") return <EmptyState />;
  if (state === "FilteredEmpty") return <EmptyState filtered />;
  if (state === "RecoverableError")
    return <ErrorState retry={() => undefined} />;
  return (
    <div className="space-y-4">
      {state === "Refreshing" ? (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <Icon className="size-4 animate-spin" name="refresh" />
          Refreshing notes
        </p>
      ) : null}
      <NotesTable
        notes={[fixture]}
        pageInfo={{ page: 1, pageSize: 10, total: 1, hasNext: false }}
        query={{ q: "", sort: "updated-desc", page: 1 }}
      />
    </div>
  );
}

function MutationSpecimen({
  state,
}: {
  state: (typeof mutationStates)[number];
}) {
  if (state === "Idle")
    return <NoteForm mode="create" save={async () => undefined} />;
  const copy = {
    Submitting: [
      "Saving note",
      "The submit action stays disabled while the request is pending.",
    ],
    Success: [
      "Note created",
      "A toast confirms the mutation and the collection refreshes.",
    ],
    ValidationError: [
      "Check the title",
      "Field-level feedback points to the exact correction.",
    ],
    ServerError: [
      "The note could not be saved",
      "The draft remains in the form for another attempt.",
    ],
    Conflict: [
      "A newer version exists",
      "Reload the latest note before applying these edits.",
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
            Saving note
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
