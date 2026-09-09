import { UsageDashboard } from "@/features/console/usage-dashboard";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
export default async function UsagePage() {
  const [keys, usage] = await Promise.all([
    serverApi.listKeys(),
    serverApi.listUsage(),
  ]);
  return <UsageDashboard keys={keys.data} usage={usage.data} />;
}
