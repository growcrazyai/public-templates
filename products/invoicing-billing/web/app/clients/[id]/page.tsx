import { notFound } from "next/navigation";
import { ClientDetail } from "@/features/billing/client-detail";
import { ServerApiError, serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function ClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const [client, invoices] = await Promise.all([
      serverApi.getClient(id),
      serverApi.listInvoices(),
    ]);
    return (
      <ClientDetail
        client={client.data}
        invoices={invoices.data.filter((invoice) => invoice.clientId === id)}
      />
    );
  } catch (error) {
    if (error instanceof ServerApiError && error.status === 404) notFound();
    throw error;
  }
}
