import { AvailabilityForm } from "@/features/booking/availability-form";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function AvailabilityPage() {
  const result = await serverApi.getAvailability();
  return <AvailabilityForm initial={result.data} />;
}
