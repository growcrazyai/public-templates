import { notFound } from "next/navigation";
import { InvoiceDetail } from "@/features/billing/invoice-detail";
import { ServerApiError, serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const invoice = await serverApi.getInvoice(id);
    const client = await serverApi.getClient(invoice.data.clientId);
    return <InvoiceDetail client={client.data} initialInvoice={invoice.data} />;
  } catch (error) {
    if (error instanceof ServerApiError && error.status === 404) notFound();
    throw error;
  }
}
