import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shell/page-header";
import { BookingDetail } from "@/features/booking/booking-detail";
import { ServerApiError, serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const result = await serverApi.getBooking(id);
    return <div className="space-y-7"><PageHeader eyebrow="Booking detail" title={result.data.customerName} description="Review the appointment and keep its operational status current." /><BookingDetail booking={result.data} /></div>;
  } catch (error) {
    if (error instanceof ServerApiError && error.status === 404) notFound();
    throw error;
  }
}
