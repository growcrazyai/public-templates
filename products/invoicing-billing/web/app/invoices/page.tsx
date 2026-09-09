import { InvoiceList } from "@/features/billing/invoice-list";
import { serverApi } from "@/lib/api/server";
const allowed = new Set(["draft", "sent", "paid", "overdue", "void"]);
export const dynamic = "force-dynamic";
export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const requested = (await searchParams).status;
  const status = requested && allowed.has(requested) ? requested : undefined;
  const invoices = await serverApi.listInvoices(status);
  return (
    <InvoiceList invoices={invoices.data} {...(status ? { status } : {})} />
  );
}
