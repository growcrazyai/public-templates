import { ClientList } from "@/features/billing/client-list";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function ClientsPage() {
  const [clients, invoices] = await Promise.all([
    serverApi.listClients(),
    serverApi.listInvoices(),
  ]);
  return <ClientList clients={clients.data} invoices={invoices.data} />;
}
