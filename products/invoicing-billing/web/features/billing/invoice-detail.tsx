"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { useToast } from "@/components/ui/toast";
import {
  api,
  ApiClientError,
  type CheckoutSession,
  type Client,
  type Invoice,
} from "@/lib/api/client";
import { money } from "./shared";
export function InvoiceDetail({
  initialInvoice,
  client,
}: {
  initialInvoice: Invoice;
  client: Client;
}) {
  const [invoice, setInvoice] = useState(initialInvoice);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmVoid, setConfirmVoid] = useState(false);
  const [checkout, setCheckout] = useState<CheckoutSession | null>(null);
  const toast = useToast();
  const message = (value: unknown) =>
    value instanceof ApiClientError
      ? value.message
      : "The invoice action could not be completed.";
  const refresh = async () =>
    setInvoice((await api.getInvoice(invoice.id)).data);
  async function issue() {
    setPending("issue");
    setError(null);
    try {
      setInvoice((await api.issueInvoice(invoice.id)).data);
      toast({
        title: "Invoice issued",
        description: `${invoice.number} can now enter payment.`,
      });
    } catch (value) {
      setError(message(value));
    } finally {
      setPending(null);
    }
  }
  async function voidInvoice() {
    setPending("void");
    setError(null);
    try {
      setInvoice((await api.voidInvoice(invoice.id)).data);
      setConfirmVoid(false);
      toast({ title: "Invoice voided" });
    } catch (value) {
      setError(message(value));
      setConfirmVoid(false);
    } finally {
      setPending(null);
    }
  }
  async function startCheckout() {
    setPending("checkout");
    setError(null);
    try {
      setCheckout((await api.createCheckout(invoice.id)).data);
    } catch (value) {
      setError(message(value));
    } finally {
      setPending(null);
    }
  }
  async function completeCheckout() {
    if (!checkout) return;
    setPending("payment");
    setError(null);
    try {
      await api.fakeCompleteCheckout(checkout.id);
      await refresh();
      setCheckout(null);
      toast({
        title: "Payment reconciled",
        description: `${invoice.number} now has no balance due.`,
      });
    } catch (value) {
      setError(message(value));
    } finally {
      setPending(null);
    }
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-end gap-2 print:hidden">
        <Button onClick={() => window.print()} variant="ghost">
          <Icon className="size-4" name="print" />
          Print
        </Button>
        {invoice.status === "draft" ? (
          <Button
            disabled={pending !== null}
            onClick={() => void issue()}
            variant="secondary"
          >
            {pending === "issue" ? "Issuing" : "Issue invoice"}
          </Button>
        ) : null}
        {invoice.status === "sent" || invoice.status === "overdue" ? (
          <Button
            disabled={pending !== null}
            onClick={() => void startCheckout()}
          >
            {pending === "checkout"
              ? "Opening checkout"
              : `Pay ${money(invoice.amountDueCents)}`}
          </Button>
        ) : null}
        {invoice.status !== "void" ? (
          <Button
            disabled={pending !== null}
            onClick={() => setConfirmVoid(true)}
            variant="ghost"
          >
            Void
          </Button>
        ) : null}
      </div>
      {error ? (
        <div
          className="border-destructive bg-surface flex gap-3 rounded-xl border p-4"
          role="alert"
        >
          <Icon className="text-destructive size-5 shrink-0" name="alert" />
          <div>
            <p className="font-semibold">Invoice action needs attention</p>
            <p className="text-muted-foreground mt-1 text-sm">{error}</p>
          </div>
        </div>
      ) : null}
      {checkout ? (
        <section className="border-accent bg-accent-soft rounded-xl border p-5 print:hidden">
          <p className="text-accent-strong text-xs font-bold tracking-wider uppercase">
            Fake provider checkout
          </p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">
                Confirm {money(checkout.amountCents)}
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Session {checkout.id} · no provider key required for this local
                flow.
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setCheckout(null)} variant="secondary">
                Cancel payment
              </Button>
              <Button
                disabled={pending === "payment"}
                onClick={() => void completeCheckout()}
              >
                {pending === "payment"
                  ? "Reconciling payment"
                  : "Complete fake payment"}
              </Button>
            </div>
          </div>
        </section>
      ) : null}
      <article className="border-border bg-surface mx-auto max-w-4xl rounded-xl border p-6 shadow-sm md:p-10 print:border-0 print:p-0 print:shadow-none">
        <header className="border-border flex flex-col gap-8 border-b pb-8 sm:flex-row sm:justify-between">
          <div>
            <p className="text-accent-strong text-sm font-bold tracking-[0.2em] uppercase">
              Ledgerline
            </p>
            <h1 className="mt-4 text-4xl font-semibold">Invoice</h1>
            <p className="text-muted-foreground mt-2 font-mono text-sm">
              {invoice.number}
            </p>
          </div>
          <div className="sm:text-right">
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
            <p className="text-muted-foreground mt-4 text-sm">
              Due {invoice.dueDate}
            </p>
          </div>
        </header>
        <section className="grid gap-7 py-8 sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Bill to
            </p>
            <p className="mt-3 font-semibold">{client.company}</p>
            <p className="text-muted-foreground mt-1 text-sm leading-6">
              {client.name}
              <br />
              {client.billingAddress}
              <br />
              {client.email}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Balance due
            </p>
            <p className="mt-3 text-3xl font-semibold">
              {money(invoice.amountDueCents)}
            </p>
          </div>
        </section>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-border text-muted-foreground border-y text-xs tracking-wider uppercase">
              <tr>
                <th className="py-3">Description</th>
                <th className="py-3 text-right">Qty</th>
                <th className="py-3 text-right">Rate</th>
                <th className="py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {invoice.lineItems.map((line) => (
                <tr key={line.id}>
                  <td className="py-4 font-medium">{line.description}</td>
                  <td className="py-4 text-right">{line.quantity}</td>
                  <td className="py-4 text-right">
                    {money(line.unitPriceCents)}
                  </td>
                  <td className="py-4 text-right font-semibold">
                    {money(line.amountCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-7 ml-auto max-w-sm space-y-2 text-sm">
          <p className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <b>{money(invoice.subtotalCents)}</b>
          </p>
          <p className="flex justify-between">
            <span className="text-muted-foreground">
              Tax ({(invoice.taxRateBps / 100).toFixed(2)}%)
            </span>
            <b>{money(invoice.taxCents)}</b>
          </p>
          <p className="border-border flex justify-between border-t pt-3 text-lg">
            <span>Total</span>
            <b>{money(invoice.totalCents)}</b>
          </p>
        </div>
      </article>
      <ConfirmDialog
        confirmLabel="Void invoice"
        description={
          invoice.status === "paid"
            ? "Paid invoices retain their reconciled payment and the server will refuse this transition."
            : "This removes the balance due while preserving the invoice in the ledger."
        }
        onConfirm={() => void voidInvoice()}
        onOpenChange={setConfirmVoid}
        open={confirmVoid}
        pending={pending === "void"}
        pendingLabel="Voiding invoice"
        title={`Void ${invoice.number}?`}
      />
    </div>
  );
}
