"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { GuardedRoute, useSession } from "@/features/auth/session";
import { SubscriptionStatus, UsageBar } from "@/features/billing/billing";
import { api } from "@/lib/api/client";

export default function OverviewPage() {
  return (
    <GuardedRoute>
      <OverviewContent />
    </GuardedRoute>
  );
}

function OverviewContent() {
  const session = useSession();
  const organizations = useQuery({
    queryKey: ["organizations"],
    queryFn: () => api.listOrganizations(),
  });
  const subscription = useQuery({
    queryKey: ["subscription"],
    queryFn: () => api.getSubscription(),
  });
  const notes = useQuery({
    queryKey: ["notes", "overview"],
    queryFn: () => api.listNotes({ q: "", sort: "updated-desc", page: 1 }),
  });
  if (organizations.isPending || subscription.isPending || notes.isPending)
    return <PageSkeleton />;
  if (organizations.isError || subscription.isError || notes.isError)
    return (
      <ErrorState
        title="Workspace overview could not be loaded"
        retry={() => {
          void organizations.refetch();
          void subscription.refetch();
          void notes.refetch();
        }}
      />
    );
  const active = organizations.data.data.find(
    (item) => item.organization.id === session.user?.activeOrganizationId,
  );
  const needsAttention =
    subscription.data.data.status === "past_due" ||
    subscription.data.data.status === "incomplete";
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={active?.organization.name ?? "Workspace"}
        title={`Good to see you, ${session.user?.name.split(" ")[0] ?? "there"}`}
        description="Your active organization, subscription health, and recent shared work are together here."
        actions={
          <Button asChild>
            <Link href="/examples/notes/new">
              <Icon className="size-4" name="plus" />
              New note
            </Link>
          </Button>
        }
      />
      {needsAttention ? (
        <section className="border-destructive/30 bg-destructive/5 flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Billing needs attention</p>
            <p className="text-muted-foreground mt-1 text-sm">
              Update the active workspace payment details to keep paid features
              available.
            </p>
          </div>
          <Button asChild variant="secondary">
            <Link href="/settings/billing">Review billing</Link>
          </Button>
        </section>
      ) : null}
      <section
        aria-label="Workspace summary"
        className="border-border bg-border grid gap-px overflow-hidden rounded-xl border sm:grid-cols-3"
      >
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Organizations</p>
          <p className="mt-3 text-3xl font-semibold">
            {organizations.data.data.length}
          </p>
          <Link
            className="text-accent-strong mt-3 inline-block text-sm font-semibold"
            href="/organizations"
          >
            Manage
          </Link>
        </div>
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Shared notes</p>
          <p className="mt-3 text-3xl font-semibold">
            {notes.data.pageInfo.total}
          </p>
          <Link
            className="text-accent-strong mt-3 inline-block text-sm font-semibold"
            href="/examples/notes"
          >
            Browse notes
          </Link>
        </div>
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Your role</p>
          <p className="mt-3 text-3xl font-semibold capitalize">
            {active?.membership.role ?? "Member"}
          </p>
          <p className="text-muted-foreground mt-3 text-sm">
            In the active workspace
          </p>
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border-border bg-surface space-y-4 rounded-xl border p-5 md:p-7">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Plan health</h2>
            <Link
              className="text-accent-strong text-sm font-semibold"
              href="/settings/billing"
            >
              Billing
            </Link>
          </div>
          <SubscriptionStatus subscription={subscription.data.data} />
          <UsageBar
            used={subscription.data.data.usage.seats}
            limit={subscription.data.data.usage.seatLimit}
          />
        </section>
        <section className="border-border bg-surface rounded-xl border p-5 md:p-7">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recent notes</h2>
            <Link
              className="text-accent-strong text-sm font-semibold"
              href="/examples/notes"
            >
              View all
            </Link>
          </div>
          <div className="divide-border mt-4 divide-y">
            {notes.data.data.slice(0, 4).map((note) => (
              <Link
                className="hover:text-accent-strong flex min-h-14 items-center justify-between gap-4 py-3"
                href={`/examples/notes/${note.id}`}
                key={note.id}
              >
                <span className="truncate font-medium">{note.title}</span>
                <Icon className="size-4 shrink-0" name="chevron" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
