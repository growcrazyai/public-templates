import { notFound } from "next/navigation";

import { SlotPicker } from "@/features/booking/slot-picker";
import { ServerApiError, serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function PublicBookingPage({ params }: { params: Promise<{ service: string }> }) {
  const { service: slug } = await params;
  try {
    const [result, services] = await Promise.all([serverApi.getService(slug), serverApi.listServices()]);
    return <SlotPicker service={result.data} services={services.data} />;
  } catch (error) {
    if (error instanceof ServerApiError && error.status === 404) notFound();
    throw error;
  }
}
