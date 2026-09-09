import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { Invoice, InvoiceStatus } from "@/lib/api/client";
import { money } from "./shared";
const statuses: Array<InvoiceStatus | "all"> = [
  "all",
  "draft",
  "sent",
  "paid",
  "overdue",
  "void",
];
export function InvoiceList({
  invoices,
  status,
}: {
  invoices: Invoice[];
  status?: string;
}) {
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Billing ledger"
        title="Invoices"
        description="Filter the lifecycle, inspect due balances, and open any invoice for delivery or payment actions."
        actions={
          <Button asChild>
            <Link href="/invoices/new">
              <Icon className="size-4" name="plus" />
              New invoice
            </Link>
          </Button>
        }
      />
      <nav
        aria-label="Invoice status"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {statuses.map((item) => (
          <Link
            aria-current={(status ?? "all") === item ? "page" : undefined}
            className={
              (status ?? "all") === item
                ? "bg-accent text-accent-foreground rounded-full px-4 py-2 text-sm font-semibold"
                : "border-border bg-surface hover:bg-surface-raised rounded-full border px-4 py-2 text-sm font-semibold"
            }
            href={item === "all" ? "/invoices" : `/invoices?status=${item}`}
            key={item}
          >
            {item[0]!.toUpperCase() + item.slice(1)}
          </Link>
        ))}
      </nav>
      <section className="border-border bg-surface overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-border text-muted-foreground border-b text-xs tracking-wider uppercase">
            <tr>
              <th className="px-5 py-4">Invoice</th>
              <th className="px-5 py-4">Client</th>
              <th className="px-5 py-4">Due</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4 text-right">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {invoices.map((invoice) => (
              <tr key={invoice.id}>
                <td className="px-5 py-4">
                  <Link
                    className="text-accent-strong font-semibold"
                    href={`/invoices/${invoice.id}`}
                  >
                    {invoice.number}
                  </Link>
                </td>
                <td className="px-5 py-4">{invoice.clientName}</td>
                <td className="text-muted-foreground px-5 py-4">
                  {invoice.dueDate}
                </td>
                <td className="px-5 py-4">
                  <span
                    className={
                      invoice.status === "overdue"
                        ? "text-destructive font-semibold capitalize"
                        : invoice.status === "paid"
                          ? "text-success font-semibold capitalize"
                          : "font-semibold capitalize"
                    }
                  >
                    {invoice.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-right font-semibold">
                  {money(invoice.amountDueCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!invoices.length ? (
          <div className="p-8 text-center">
            <p className="font-semibold">No {status} invoices</p>
            <p className="text-muted-foreground mt-2 text-sm">
              Choose another status to review the rest of the ledger.
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
