"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { PageHeader } from "@/components/shell/page-header";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { GuardedRoute, useSession } from "@/features/auth/session";
import {
  api,
  type Invoice,
  type Plan,
  type Subscription,
} from "@/lib/api/client";

export type BillingInterval = "monthly" | "yearly";

function money(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function BillingIntervalToggle({
  value,
  onChange,
}: {
  value: BillingInterval;
  onChange: (value: BillingInterval) => void;
}) {
  return (
    <div
      aria-label="Billing interval"
      className="border-border bg-surface inline-flex rounded-lg border p-1"
      role="group"
    >
      <Button
        aria-pressed={value === "monthly"}
        onClick={() => onChange("monthly")}
        size="compact"
        variant={value === "monthly" ? "primary" : "ghost"}
      >
        Monthly
      </Button>
      <Button
        aria-pressed={value === "yearly"}
        onClick={() => onChange("yearly")}
        size="compact"
        variant={value === "yearly" ? "primary" : "ghost"}
      >
        Yearly <span className="text-xs">2 months free</span>
      </Button>
    </div>
  );
}

export function CheckoutButton({
  plan,
  interval,
}: {
  plan: Plan;
  interval: BillingInterval;
}) {
  const session = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (session.status !== "authenticated")
    return (
      <Button asChild className="w-full">
        <Link href="/sign-in">Sign in to choose {plan.name}</Link>
      </Button>
    );
  async function checkout() {
    setPending(true);
    setError(null);
    try {
      const result = await api.checkout({ planId: plan.id, interval });
      window.location.assign(result.data.url);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Checkout could not start.",
      );
      setPending(false);
    }
  }
  return (
    <div>
      <Button
        className="w-full"
        disabled={pending}
        onClick={() => void checkout()}
        variant={plan.id === "team" ? "primary" : "secondary"}
      >
        {pending
          ? "Opening checkout"
          : plan.id === "free"
            ? "Choose Free"
            : `Choose ${plan.name}`}
      </Button>
      {error ? <p className="text-destructive mt-2 text-sm">{error}</p> : null}
    </div>
  );
}

export function PlanCard({
  plan,
  interval,
  featured = false,
}: {
  plan: Plan;
  interval: BillingInterval;
  featured?: boolean;
}) {
  const price = interval === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
  return (
    <article
      className={`bg-surface flex flex-col rounded-xl border p-6 ${featured ? "border-accent ring-accent ring-1" : "border-border"}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{plan.name}</h2>
        {featured ? (
          <span className="bg-accent/10 text-accent-strong rounded-full px-2.5 py-1 text-xs font-semibold">
            Most popular
          </span>
        ) : null}
      </div>
      <p className="mt-5">
        <span className="text-4xl font-semibold tracking-tight">
          {money(price)}
        </span>
        <span className="text-muted-foreground text-sm">
          /{interval === "monthly" ? "month" : "year"}
        </span>
      </p>
      <p className="text-muted-foreground mt-2 text-sm">
        Up to {plan.seatLimit} seats
      </p>
      <ul className="my-6 flex-1 space-y-3 text-sm">
        {plan.features.map((feature) => (
          <li className="flex gap-2" key={feature}>
            <Icon
              className="text-success mt-0.5 size-4 shrink-0"
              name="check"
            />
            {feature}
          </li>
        ))}
      </ul>
      <CheckoutButton plan={plan} interval={interval} />
    </article>
  );
}

export function SubscriptionStatus({
  subscription,
}: {
  subscription: Subscription;
}) {
  const label = subscription.status.replace("_", " ");
  const attention =
    subscription.status === "past_due" || subscription.status === "incomplete";
  return (
    <div
      className={`rounded-xl border p-5 ${attention ? "border-destructive/30 bg-destructive/5" : "border-border bg-surface"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-muted-foreground text-sm">Current plan</p>
          <p className="mt-1 text-xl font-semibold capitalize">
            {subscription.planId}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${attention ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success"}`}
        >
          {label}
        </span>
      </div>
      {subscription.renewsAt ? (
        <p className="text-muted-foreground mt-4 text-sm">
          {subscription.status === "canceled" ? "Access ends" : "Renews"}{" "}
          {new Date(subscription.renewsAt).toLocaleDateString()}
        </p>
      ) : null}
    </div>
  );
}

export function UsageBar({
  used,
  limit,
  label = "Seats",
}: {
  used: number;
  limit: number;
  label?: string;
}) {
  const percentage = Math.min(100, Math.round((used / limit) * 100));
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">
          {used} of {limit}
        </span>
      </div>
      <div
        aria-label={`${label}: ${used} of ${limit}`}
        aria-valuemax={limit}
        aria-valuemin={0}
        aria-valuenow={used}
        className="bg-surface-raised mt-2 h-2 overflow-hidden rounded-full"
        role="progressbar"
      >
        <div
          className="bg-accent h-full rounded-full"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export function InvoiceTable({ invoices }: { invoices: Invoice[] }) {
  if (invoices.length === 0)
    return (
      <p className="text-muted-foreground py-8 text-sm">No invoices yet.</p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="border-border text-muted-foreground border-b text-xs tracking-wider uppercase">
          <tr>
            <th className="py-3 font-semibold">Invoice</th>
            <th className="py-3 font-semibold">Issued</th>
            <th className="py-3 font-semibold">Status</th>
            <th className="py-3 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-border divide-y">
          {invoices.map((invoice) => (
            <tr key={invoice.id}>
              <td className="py-4 font-medium">{invoice.id}</td>
              <td className="text-muted-foreground py-4">
                {new Date(invoice.issuedAt).toLocaleDateString()}
              </td>
              <td className="py-4 capitalize">{invoice.status}</td>
              <td className="py-4 text-right font-medium">
                {money(invoice.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ManageBillingButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function openPortal() {
    setPending(true);
    setError(null);
    try {
      const result = await api.portal();
      window.location.assign(result.data.url);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Billing portal could not open.",
      );
      setPending(false);
    }
  }
  return (
    <div>
      <Button
        disabled={pending}
        onClick={() => void openPortal()}
        variant="secondary"
      >
        {pending ? "Opening portal" : "Manage billing"}
      </Button>
      {error ? <p className="text-destructive mt-2 text-sm">{error}</p> : null}
    </div>
  );
}

export function Paywall({
  feature,
  children,
}: {
  feature: string;
  children?: ReactNode;
}) {
  return (
    <section className="border-accent/30 bg-accent/5 rounded-xl border p-5">
      <p className="text-accent-strong text-xs font-bold tracking-widest uppercase">
        Scale feature
      </p>
      <h3 className="mt-2 text-lg font-semibold">Unlock {feature}</h3>
      <p className="text-muted-foreground mt-2 text-sm leading-6">
        Move to Scale to give this workspace advanced controls and more
        capacity.
      </p>
      <div className="mt-4">
        {children ?? (
          <Button asChild>
            <Link href="/pricing">Compare plans</Link>
          </Button>
        )}
      </div>
    </section>
  );
}

export function PricingView() {
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const plans = useQuery({
    queryKey: ["plans"],
    queryFn: () => api.listPlans(),
  });
  if (plans.isPending) return <PageSkeleton />;
  if (plans.isError)
    return (
      <ErrorState
        title="Plans could not be loaded"
        retry={() => void plans.refetch()}
      />
    );
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Simple pricing"
        title="A plan for every stage"
        description="Start with shared notes, then add seats and controls as your workspace grows."
        actions={
          <BillingIntervalToggle value={interval} onChange={setInterval} />
        }
      />
      <div className="grid gap-5 lg:grid-cols-3">
        {plans.data.data.map((plan) => (
          <PlanCard
            featured={plan.id === "team"}
            interval={interval}
            key={plan.id}
            plan={plan}
          />
        ))}
      </div>
      <p className="text-muted-foreground text-center text-sm">
        Yearly prices include two months at no additional cost. All amounts are
        USD.
      </p>
    </div>
  );
}

export function BillingSettings() {
  return (
    <GuardedRoute>
      <BillingContent />
    </GuardedRoute>
  );
}

function BillingContent() {
  const subscription = useQuery({
    queryKey: ["subscription"],
    queryFn: () => api.getSubscription(),
  });
  const invoices = useQuery({
    queryKey: ["invoices"],
    queryFn: () => api.listInvoices(),
  });
  const entitlement = useQuery({
    queryKey: ["entitlement", "advanced-controls"],
    queryFn: () => api.getEntitlement("advanced-controls"),
  });
  if (subscription.isPending || invoices.isPending || entitlement.isPending)
    return <PageSkeleton />;
  if (subscription.isError || invoices.isError || entitlement.isError)
    return (
      <ErrorState
        title="Billing details could not be loaded"
        retry={() => {
          void subscription.refetch();
          void invoices.refetch();
          void entitlement.refetch();
        }}
      />
    );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Subscription</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            Plan, usage, and payment history for the active workspace.
          </p>
        </div>
        <ManageBillingButton />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <SubscriptionStatus subscription={subscription.data.data} />
        <section className="border-border bg-surface rounded-xl border p-5">
          <UsageBar
            used={subscription.data.data.usage.seats}
            limit={subscription.data.data.usage.seatLimit}
          />
        </section>
      </div>
      {!entitlement.data.data.allowed ? (
        <Paywall feature="advanced controls" />
      ) : (
        <section className="border-success/30 bg-success/5 rounded-xl border p-5">
          <p className="text-success font-semibold">
            Advanced controls are enabled
          </p>
          <p className="text-muted-foreground mt-2 text-sm">
            This workspace has access through its Scale subscription.
          </p>
        </section>
      )}
      <section className="border-border bg-surface rounded-xl border p-5 md:p-7">
        <h2 className="text-lg font-semibold">Invoice history</h2>
        <InvoiceTable invoices={invoices.data.data} />
      </section>
    </div>
  );
}

export function CheckoutResult({ outcome }: { outcome: "success" | "cancel" }) {
  const success = outcome === "success";
  return (
    <div className="mx-auto max-w-xl py-12 text-center">
      <span
        className={`mx-auto grid size-12 place-items-center rounded-full ${success ? "bg-success/10 text-success" : "bg-surface-raised text-muted-foreground"}`}
      >
        <Icon className="size-6" name={success ? "check" : "x"} />
      </span>
      <h1 className="mt-5 text-3xl font-semibold">
        {success ? "Checkout complete" : "Checkout canceled"}
      </h1>
      <p className="text-muted-foreground mt-3 leading-7">
        {success
          ? "The local provider accepted the checkout. Subscription changes arrive through signed webhook events."
          : "No changes were made. Your current plan remains active."}
      </p>
      <div className="mt-7 flex justify-center gap-3">
        <Button asChild>
          <Link href="/settings/billing">View billing</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/pricing">Back to pricing</Link>
        </Button>
      </div>
    </div>
  );
}
