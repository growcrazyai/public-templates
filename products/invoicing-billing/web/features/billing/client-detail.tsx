import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { Client, Invoice } from "@/lib/api/client";
import { money } from "./shared";
export function ClientDetail({
  client,
  invoices,
}: {
  client: Client;
  invoices: Invoice[];
}) {
  return (
    <div className="space-y-7">
      <header className="border-border flex flex-col gap-5 border-b pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-accent-strong text-xs font-bold tracking-widest uppercase">
            Client record
          </p>
          <h1 className="mt-2 text-3xl font-semibold">{client.company}</h1>
          <p className="text-muted-foreground mt-2">
            {client.name} · {client.email} · {client.phone}
          </p>
        </div>
        <Button asChild variant="ghost">
          <Link href="/clients">
            <Icon className="size-4" name="back" />
            All clients
          </Link>
        </Button>
      </header>
      <section className="grid gap-5 lg:grid-cols-[0.7fr_1.3fr]">
        <div className="border-border bg-surface rounded-xl border p-5">
          <h2 className="font-semibold">Billing details</h2>
          <p className="text-muted-foreground mt-4 text-sm leading-6">
            {client.billingAddress}
          </p>
          <p className="text-muted-foreground mt-5 text-xs tracking-wider uppercase">
            Currency
          </p>
          <p className="mt-1 font-semibold">{client.currency}</p>
        </div>
        <div className="border-border bg-surface overflow-hidden rounded-xl border">
          <div className="border-border border-b px-5 py-4">
            <h2 className="font-semibold">Invoice history</h2>
          </div>
          <div className="divide-border divide-y">
            {invoices.map((invoice) => (
              <Link
                className="hover:bg-surface-raised flex items-center justify-between gap-5 px-5 py-4"
                href={`/invoices/${invoice.id}`}
                key={invoice.id}
              >
                <div>
                  <p className="font-semibold">{invoice.number}</p>
                  <p className="text-muted-foreground mt-1 text-xs capitalize">
                    {invoice.status} · due {invoice.dueDate}
                  </p>
                </div>
                <span className="font-semibold">
                  {money(invoice.totalCents)}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
