import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EditNoteForm } from "@/features/notes/use-notes";
import { ServerApiError, serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function EditNotePage({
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
    <div className="mx-auto max-w-3xl space-y-7">
      <PageHeader
        eyebrow="Notes"
        title="Edit note"
        description="Saving uses the last update time to prevent overwriting a newer version."
        actions={
          <Button asChild variant="ghost">
            <Link href={`/examples/notes/${id}`}>
              <Icon className="size-4" name="back" />
              Cancel
            </Link>
          </Button>
        }
      />
      <section className="border-border bg-surface rounded-xl border p-5 md:p-7">
        <EditNoteForm note={envelope.data} />
      </section>
    </div>
  );
}
