import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import type { Client, Invoice } from "@/lib/api/client";
import { money } from "./shared";
export function ClientList({
  clients,
  invoices,
}: {
  clients: Client[];
  invoices: Invoice[];
}) {
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Accounts"
        title="Clients"
        description="Billing contacts, delivery details, invoice history, and current exposure in one index."
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {clients.map((client) => {
          const clientInvoices = invoices.filter(
            (item) => item.clientId === client.id,
          );
          const due = clientInvoices.reduce(
            (sum, item) => sum + item.amountDueCents,
            0,
          );
          return (
            <Link
              className="border-border bg-surface hover:bg-surface-raised rounded-xl border p-5 transition-colors"
              href={`/clients/${client.id}`}
              key={client.id}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold">{client.company}</h2>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {client.name}
                  </p>
                </div>
                <span className="bg-accent-soft text-accent-strong rounded-full px-2.5 py-1 text-xs font-semibold">
                  {clientInvoices.length} invoices
                </span>
              </div>
              <p className="text-muted-foreground mt-7 text-xs tracking-wider uppercase">
                Outstanding
              </p>
              <p className="mt-1 text-2xl font-semibold">{money(due)}</p>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
