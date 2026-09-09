import { PageHeader } from "@/components/shell/page-header";
import { LiveEditor } from "@/features/live/live-editor";
import { serverApi } from "@/lib/api/server";
import { getLiveWebSocketUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function SharedNotePage({ params, searchParams }: { params: Promise<{ id: string; noteId: string }>; searchParams: Promise<{ user?: string }> }) {
  const { id, noteId } = await params;
  const userId = (await searchParams).user ?? "67a000000000000000000001";
  const result = await serverApi.getSharedNote(noteId, userId);
  return <div className="space-y-6"><PageHeader eyebrow="Live project note" title={result.data.note.title} description="Presence, typing, cursor position, revision conflicts, and reconnect state stay scoped to this room." />
    <LiveEditor initialNote={result.data.note} permission={result.data.permission} projectId={id} userId={userId} webSocketBase={getLiveWebSocketUrl()} />
  </div>;
}
