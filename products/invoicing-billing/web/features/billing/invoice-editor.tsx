"use client";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { api, ApiClientError, type Client } from "@/lib/api/client";
import { money } from "./shared";
type DraftLine = {
  id: number;
  description: string;
  quantity: string;
  unitPrice: string;
};
export function InvoiceEditor({ clients }: { clients: Client[] }) {
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [dueDate, setDueDate] = useState("2026-10-31");
  const [taxRate, setTaxRate] = useState("8.25");
  const [lines, setLines] = useState<DraftLine[]>([
    {
      id: 1,
      description: "Discovery and requirements workshop",
      quantity: "1",
      unitPrice: "1200",
    },
    {
      id: 2,
      description: "Decision-ready findings package",
      quantity: "1",
      unitPrice: "850",
    },
  ]);
  const [sequence, setSequence] = useState(2);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    id: string;
    number: string;
    totalCents: number;
  } | null>(null);
  const lineAmount = (line: DraftLine) =>
    Math.max(0, Number(line.quantity) || 0) *
    Math.max(0, Math.round((Number(line.unitPrice) || 0) * 100));
  const subtotal = lines.reduce((sum, line) => sum + lineAmount(line), 0);
  const tax = Math.round((subtotal * Math.max(0, Number(taxRate) || 0)) / 100);
  const update = (id: number, change: Partial<DraftLine>) =>
    setLines((current) =>
      current.map((line) => (line.id === id ? { ...line, ...change } : line)),
    );
  async function submit() {
    setError(null);
    if (
      !clientId ||
      lines.some(
        (line) =>
          line.description.trim().length < 2 ||
          !Number.isInteger(Number(line.quantity)) ||
          Number(line.quantity) < 1 ||
          Number(line.unitPrice) < 0,
      )
    ) {
      setError(
        "Complete every line with a description, whole-number quantity, and non-negative rate.",
      );
      return;
    }
    setPending(true);
    try {
      const result = (
        await api.createInvoice({
          clientId,
          dueDate,
          taxRateBps: Math.round(Number(taxRate) * 100),
          lineItems: lines.map((line) => ({
            description: line.description,
            quantity: Number(line.quantity),
            unitPriceCents: Math.round(Number(line.unitPrice) * 100),
          })),
        })
      ).data;
      setCreated(result);
    } catch (value) {
      setError(
        value instanceof ApiClientError
          ? value.message
          : "The invoice could not be created. Your line items remain here.",
      );
    } finally {
      setPending(false);
    }
  }
  if (created)
    return (
      <div className="border-border bg-surface grid min-h-96 place-items-center rounded-xl border p-8 text-center">
        <div>
          <Icon className="text-success mx-auto size-8" name="check" />
          <h1 className="mt-4 text-2xl font-semibold">
            {created.number} is ready as a draft
          </h1>
          <p className="text-muted-foreground mt-2">
            Server total: {money(created.totalCents)}
          </p>
          <Button asChild className="mt-6">
            <Link href={`/invoices/${created.id}`}>Review invoice</Link>
          </Button>
        </div>
      </div>
    );
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Draft"
        title="New invoice"
        description="Add concrete work lines; the API recalculates every amount and tax before the draft is stored."
      />
      <section className="border-border bg-surface rounded-xl border p-5 md:p-7">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-2 text-sm font-semibold">
            Client
            <select
              className="control"
              onChange={(event) => setClientId(event.target.value)}
              value={clientId}
            >
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.company}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Due date
            <Input
              onChange={(event) => setDueDate(event.target.value)}
              type="date"
              value={dueDate}
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Tax rate (%)
            <Input
              min="0"
              onChange={(event) => setTaxRate(event.target.value)}
              step="0.01"
              type="number"
              value={taxRate}
            />
          </label>
        </div>
        <div className="mt-7 space-y-3">
          <div className="text-muted-foreground hidden grid-cols-[1fr_7rem_9rem_7rem_2.75rem] gap-3 px-1 text-xs tracking-wider uppercase md:grid">
            <span>Description</span>
            <span>Quantity</span>
            <span>Unit price</span>
            <span className="text-right">Amount</span>
            <span />
          </div>
          {lines.map((line) => (
            <div
              className="border-border grid gap-3 rounded-lg border p-3 md:grid-cols-[1fr_7rem_9rem_7rem_2.75rem] md:border-0 md:p-0"
              key={line.id}
            >
              <Input
                aria-label={`Description ${line.id}`}
                onChange={(event) =>
                  update(line.id, { description: event.target.value })
                }
                value={line.description}
              />
              <Input
                aria-label={`Quantity ${line.id}`}
                min="1"
                onChange={(event) =>
                  update(line.id, { quantity: event.target.value })
                }
                type="number"
                value={line.quantity}
              />
              <Input
                aria-label={`Unit price ${line.id}`}
                min="0"
                onChange={(event) =>
                  update(line.id, { unitPrice: event.target.value })
                }
                step="0.01"
                type="number"
                value={line.unitPrice}
              />
              <p className="self-center text-right font-semibold">
                {money(lineAmount(line))}
              </p>
              <Button
                aria-label={`Remove line ${line.id}`}
                disabled={lines.length === 1}
                onClick={() =>
                  setLines((current) =>
                    current.filter((item) => item.id !== line.id),
                  )
                }
                size="icon"
                variant="ghost"
              >
                <Icon className="size-4" name="trash" />
              </Button>
            </div>
          ))}
        </div>
        <Button
          className="mt-4"
          onClick={() => {
            const id = sequence + 1;
            setSequence(id);
            setLines((current) => [
              ...current,
              { id, description: "", quantity: "1", unitPrice: "0" },
            ]);
          }}
          variant="secondary"
        >
          <Icon className="size-4" name="plus" />
          Add line
        </Button>
        {error ? (
          <p className="text-destructive mt-5 text-sm" role="alert">
            {error}
          </p>
        ) : null}
        <div className="border-border mt-7 ml-auto max-w-sm space-y-2 border-t pt-5 text-sm">
          <p className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <b>{money(subtotal)}</b>
          </p>
          <p className="flex justify-between">
            <span className="text-muted-foreground">Tax ({taxRate || 0}%)</span>
            <b>{money(tax)}</b>
          </p>
          <p className="flex justify-between pt-2 text-lg">
            <span>Total preview</span>
            <b>{money(subtotal + tax)}</b>
          </p>
        </div>
        <div className="mt-7 flex justify-end gap-3">
          <Button asChild variant="ghost">
            <Link href="/invoices">Cancel</Link>
          </Button>
          <Button disabled={pending} onClick={() => void submit()}>
            {pending ? "Creating invoice" : "Create draft"}
          </Button>
        </div>
      </section>
    </div>
  );
}
