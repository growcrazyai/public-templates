import { InvoiceEditor } from "@/features/billing/invoice-editor";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function NewInvoicePage() {
  const clients = await serverApi.listClients();
  return <InvoiceEditor clients={clients.data} />;
}
