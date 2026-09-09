import Link from "next/link";

import type { Deal } from "@/lib/api/client";

const stages = ["lead", "qualified", "proposal", "won", "lost"] as const;

export function DealBoard({ deals }: { deals: Deal[] }) {
  return <section aria-label="Deal pipeline" className="grid gap-3 overflow-x-auto pb-2 lg:grid-cols-5">{stages.map((stage) => {
    const items = deals.filter((deal) => deal.stage === stage);
    const value = items.reduce((total, deal) => total + deal.value, 0);
    return <div className="min-w-60 rounded-xl border border-border bg-surface" key={stage}><header className="border-b border-border p-4"><div className="flex items-center justify-between"><h2 className="font-semibold capitalize">{stage}</h2><span className="rounded-full bg-surface-raised px-2 py-0.5 text-xs">{items.length}</span></div><p className="mt-2 text-sm text-muted-foreground">{money(value)}</p></header><div className="space-y-2 p-2">{items.map((deal) => <Link className="block rounded-lg border border-border bg-canvas p-3 hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" href={`/deals/${deal.id}`} key={deal.id}><strong className="block text-sm leading-5">{deal.name}</strong><span className="mt-2 block text-xs text-muted-foreground">{deal.companyName}</span><span className="mt-3 block font-semibold">{money(deal.value)}</span></Link>)}</div></div>;
  })}</section>;
}

export function money(value: number) { return new Intl.NumberFormat("en", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value); }
