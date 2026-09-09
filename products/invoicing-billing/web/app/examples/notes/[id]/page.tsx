import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { NoteDetail } from "@/features/notes/note-detail";
import { ServerApiError, serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function NotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let envelope;
  try {
    envelope = await serverApi.getNote(id);
  } catch (error) {
    if (error instanceof ServerApiError && error.status === 404) notFound();
    throw error;
  }
  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <PageHeader
        eyebrow="Note detail"
        title="Review note"
        actions={
          <Button asChild variant="ghost">
            <Link href="/examples/notes">
              <Icon className="size-4" name="back" />
              Back to notes
            </Link>
          </Button>
        }
      />
      <NoteDetail note={envelope.data} />
    </div>
  );
}
