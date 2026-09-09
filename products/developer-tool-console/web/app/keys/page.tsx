import { KeysConsole } from "@/features/console/keys-console";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
export default async function KeysPage() {
  const keys = await serverApi.listKeys();
  return <KeysConsole initialKeys={keys.data} />;
}
