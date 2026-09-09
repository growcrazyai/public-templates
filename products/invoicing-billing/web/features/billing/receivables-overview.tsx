import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { Invoice, Payment } from "@/lib/api/client";
import { money } from "./shared";

export function ReceivablesOverview({
  invoices,
  payments,
}: {
  invoices: Invoice[];
  payments: Payment[];
}) {
  const overdue = invoices.filter((item) => item.status === "overdue");
  const outstanding = invoices
    .filter((item) => item.status === "sent" || item.status === "overdue")
    .reduce((sum, item) => sum + item.amountDueCents, 0);
  return (
    <div className="space-y-8">
      <header className="border-border flex flex-col gap-5 border-b pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-accent-strong mb-2 text-xs font-bold tracking-widest uppercase">
            Receivables
          </p>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Know what is owed and what arrived
          </h1>
          <p className="text-muted-foreground mt-3 text-sm leading-6 md:text-base">
            Follow issued invoices from due date to a reconciled payment without
            rebuilding the total in a spreadsheet.
          </p>
        </div>
        <Button asChild>
          <Link href="/invoices/new">
            <Icon className="size-4" name="plus" />
            New invoice
          </Link>
        </Button>
      </header>
      <section className="border-border bg-border grid gap-px overflow-hidden rounded-xl border sm:grid-cols-3">
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Outstanding</p>
          <p className="mt-2 text-3xl font-semibold">{money(outstanding)}</p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Overdue invoices</p>
          <p className="text-destructive mt-2 text-3xl font-semibold">
            {overdue.length}
          </p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Payments recorded</p>
          <p className="mt-2 text-3xl font-semibold">{payments.length}</p>
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="border-border bg-surface overflow-hidden rounded-xl border">
          <div className="border-border flex items-center justify-between border-b px-5 py-4">
            <h2 className="font-semibold">Overdue now</h2>
            <Link
              className="text-accent-strong text-sm font-semibold"
              href="/invoices?status=overdue"
            >
              View all
            </Link>
          </div>
          <div className="divide-border divide-y">
            {overdue.map((invoice) => (
              <Link
                className="hover:bg-surface-raised flex items-center justify-between gap-5 px-5 py-4"
                href={`/invoices/${invoice.id}`}
                key={invoice.id}
              >
                <div>
                  <p className="font-semibold">{invoice.clientName}</p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {invoice.number} · due {invoice.dueDate}
                  </p>
                </div>
                <span className="text-destructive font-semibold">
                  {money(invoice.amountDueCents)}
                </span>
              </Link>
            ))}
          </div>
        </section>
        <section className="border-border bg-surface overflow-hidden rounded-xl border">
          <div className="border-border border-b px-5 py-4">
            <h2 className="font-semibold">Recent payments</h2>
          </div>
          <div className="divide-border divide-y">
            {payments.slice(0, 5).map((payment) => (
              <div
                className="flex items-center justify-between gap-5 px-5 py-4"
                key={payment.id}
              >
                <div>
                  <p className="font-semibold">{payment.clientName}</p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {payment.invoiceNumber} · {payment.paidAt.slice(0, 10)}
                  </p>
                </div>
                <span className="text-success font-semibold">
                  +{money(payment.amountCents)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
