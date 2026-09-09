import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import { InvoiceDetail } from "@/features/billing/invoice-detail";
import { InvoiceEditor } from "@/features/billing/invoice-editor";
import type { Client, Invoice } from "@/lib/api/client";

const client: Client = {
  id: "79a000000000000000000001",
  name: "Mara Bell",
  company: "Fieldwork Studio",
  email: "mara@fieldwork.example",
  phone: "+1 415 555 0132",
  billingAddress: "88 Clay Street, San Francisco, CA 94111",
  currency: "USD",
  createdAt: "2026-07-01T09:00:00.000Z",
};

const invoice: Invoice = {
  id: "79b00000000000000000000d",
  number: "INV-2026-1013",
  clientId: client.id,
  clientName: client.company,
  status: "sent",
  issuedAt: "2026-07-15T09:00:00.000Z",
  dueDate: "2026-10-17",
  lineItems: [
    {
      id: "line-13-1",
      description: "Discovery facilitation",
      quantity: 1,
      unitPriceCents: 65000,
      amountCents: 65000,
    },
  ],
  taxRateBps: 0,
  subtotalCents: 65000,
  taxCents: 0,
  totalCents: 65000,
  amountDueCents: 65000,
  createdAt: "2026-07-15T09:00:00.000Z",
  updatedAt: "2026-07-15T09:00:00.000Z",
};

function json(body: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    }),
  );
}

function renderWithToast(node: React.ReactNode) {
  return render(<ToastProvider>{node}</ToastProvider>);
}

afterEach(() => vi.unstubAllGlobals());

describe("invoice creation", () => {
  it("edits line items, previews totals, and submits the calculation inputs", async () => {
    const fetchMock = vi.fn<
      (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
    >(() =>
      json({
        data: {
          ...invoice,
          status: "draft",
          issuedAt: null,
          number: "INV-2026-1019",
          totalCents: 221913,
          amountDueCents: 221913,
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<InvoiceEditor clients={[client]} />);

    expect(screen.getByText("$2,219.13")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Add line" }));
    await userEvent.type(
      screen.getByLabelText("Description 3"),
      "Final handoff",
    );
    await userEvent.clear(screen.getByLabelText("Unit price 3"));
    await userEvent.type(screen.getByLabelText("Unit price 3"), "100");
    expect(screen.getByText("$2,327.38")).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Remove line 3" }),
    );
    expect(screen.getByText("$2,219.13")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Create draft" }));
    expect(
      await screen.findByText("INV-2026-1019 is ready as a draft"),
    ).toBeVisible();
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(request.body))).toMatchObject({
      clientId: client.id,
      taxRateBps: 825,
      lineItems: [
        { quantity: 1, unitPriceCents: 120000 },
        { quantity: 1, unitPriceCents: 85000 },
      ],
    });
  });
});

describe("invoice transitions", () => {
  it("surfaces the exact paid-invoice void conflict without changing the invoice", async () => {
    const paid = { ...invoice, status: "paid" as const, amountDueCents: 0 };
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        json(
          {
            error: {
              code: "PAID_INVOICE_CANNOT_BE_VOIDED",
              message:
                "A paid invoice cannot be voided. Record a correcting payment outside this demonstration.",
              requestId: "req-void",
            },
          },
          409,
        ),
      ),
    );
    renderWithToast(<InvoiceDetail initialInvoice={paid} client={client} />);

    await userEvent.click(screen.getByRole("button", { name: "Void" }));
    await userEvent.click(screen.getByRole("button", { name: "Void invoice" }));

    expect(
      await screen.findByText(
        "A paid invoice cannot be voided. Record a correcting payment outside this demonstration.",
      ),
    ).toBeVisible();
    expect(screen.getByText("paid")).toBeVisible();
  });

  it("moves a checkout through pending completion and refreshes the paid balance", async () => {
    const paid = {
      ...invoice,
      status: "paid" as const,
      amountDueCents: 0,
      updatedAt: "2026-09-03T12:00:00.000Z",
    };
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() =>
        json({
          data: {
            id: "checkout-1",
            invoiceId: invoice.id,
            amountCents: 65000,
            provider: "fake",
            status: "pending",
            expiresAt: "2026-09-03T12:30:00.000Z",
          },
        }),
      )
      .mockImplementationOnce(() =>
        json({ data: { disposition: "applied", paymentId: "payment-10" } }),
      )
      .mockImplementationOnce(() => json({ data: paid }));
    vi.stubGlobal("fetch", fetchMock);
    renderWithToast(<InvoiceDetail initialInvoice={invoice} client={client} />);

    await userEvent.click(screen.getByRole("button", { name: "Pay $650.00" }));
    expect(await screen.findByText("Fake provider checkout")).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Complete fake payment" }),
    );

    expect(await screen.findByText("Payment reconciled")).toBeVisible();
    expect(screen.getAllByText("$0.00")[0]).toBeVisible();
    expect(screen.getByText("paid")).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
