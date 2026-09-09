import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { CreateNoteForm } from "@/features/notes/use-notes";

export default function NewNotePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <PageHeader
        eyebrow="Notes"
        title="Create a note"
        description="Start with a clear title. You can add detail or pin it for quick access."
        actions={
          <Button asChild variant="ghost">
            <Link href="/examples/notes">
              <Icon className="size-4" name="back" />
              Back to notes
            </Link>
          </Button>
        }
      />
      <section className="border-border bg-surface rounded-xl border p-5 md:p-7">
        <CreateNoteForm />
      </section>
    </div>
  );
}
