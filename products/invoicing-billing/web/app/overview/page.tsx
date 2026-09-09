import { ReceivablesOverview } from "@/features/billing/receivables-overview";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const [invoices, payments] = await Promise.all([
    serverApi.listInvoices(),
    serverApi.listPayments(),
  ]);
  return (
    <ReceivablesOverview invoices={invoices.data} payments={payments.data} />
  );
}
