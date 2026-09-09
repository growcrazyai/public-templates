"use client";

import { useState } from "react";

import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ProductGrid } from "@/features/store/product-grid";
import type { Product } from "@/lib/api/client";

const fixture: Product = {
  id: "71a000000000000000000001", slug: "arc-desk-lamp", name: "Arc desk lamp", description: "A compact steel lamp with a broad, warm pool of light for late desk sessions.", category: "desk", imagePath: "/products/lighting.svg", active: true,
  variants: [{ id: "71b000000000000000000001", name: "Natural", sku: "OS-01-NA", priceCents: 1800, stock: 7 }], createdAt: "2026-08-12T09:00:00.000Z", updatedAt: "2026-09-01T09:00:00.000Z",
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
        {routeState === "NotFound" ? <RoutePanel eyebrow="Not found" title="That product is no longer available" body="Return to the shop and choose another product." /> : <RoutePanel eyebrow="Page error" title="This page could not be loaded" body="Retry without losing the current application shell." retry />}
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
  if (state === "Empty") return <StateEmpty title="No products yet" body="Add the first catalog product to open the storefront." />;
  if (state === "FilteredEmpty") return <StateEmpty title="No matching products" body="Try another word or clear the current category." />;
  if (state === "RecoverableError") return <ErrorState title="Products could not be loaded" retry={() => undefined} />;
  return (
    <div className="space-y-4">
      {state === "Refreshing" ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="size-4 animate-spin" name="refresh" />Refreshing products</p> : null}
      <ProductGrid products={[fixture]} />
    </div>
  );
}

function MutationSpecimen({ state }: { state: (typeof mutationStates)[number] }) {
  const copy = {
    Idle: ["Ready to add", "A stocked variant can be added to the cart."],
    Submitting: ["Processing payment", "Checkout stays disabled while the fake provider and stock transaction run."],
    Success: ["Order paid", "The success route confirms payment and links to the order."],
    ValidationError: ["Check the checkout details", "Field feedback identifies a missing name or invalid email."],
    ServerError: ["Checkout could not finish", "The cart remains visible for another attempt."],
    Conflict: ["Stock changed", "The whole payment transition rolls back when any line is unavailable."],
  }[state];
  return (
    <div className="flex min-h-52 items-center justify-center">
      <div className="max-w-md rounded-xl border border-border bg-surface p-5 text-center">
        <Icon className="mx-auto size-6 text-accent-strong" name={state === "Success" ? "check" : state === "Submitting" ? "refresh" : "alert"} />
        <h3 className="mt-3 font-semibold">{copy[0]}</h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy[1]}</p>
        {state === "Submitting" ? <Button className="mt-4" disabled>Processing payment</Button> : state === "Idle" ? <Button className="mt-4">Add to cart</Button> : null}
      </div>
    </div>
  );
}

function StateEmpty({ title, body }: { title: string; body: string }) { return <div className="grid min-h-52 place-items-center text-center"><div><h3 className="text-xl font-semibold">{title}</h3><p className="mt-2 text-sm text-muted-foreground">{body}</p></div></div>; }

function RoutePanel({ eyebrow, title, body, retry = false }: { eyebrow: string; title: string; body: string; retry?: boolean }) {
  return (
    <div className="grid min-h-52 place-items-center text-center">
      <div className="max-w-md"><p className="text-xs font-bold uppercase tracking-widest text-accent-strong">{eyebrow}</p><h3 className="mt-3 text-2xl font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>{retry ? <Button className="mt-5" variant="secondary">Try again</Button> : null}</div>
    </div>
  );
}
