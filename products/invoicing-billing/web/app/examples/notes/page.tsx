import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { NotesController } from "@/features/notes/use-notes";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

const sorts = new Set([
  "updated-desc",
  "updated-asc",
  "title-asc",
  "title-desc",
]);

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const q = typeof raw.q === "string" ? raw.q.slice(0, 120) : "";
  const sort =
    typeof raw.sort === "string" && sorts.has(raw.sort)
      ? (raw.sort as
          "updated-desc" | "updated-asc" | "title-asc" | "title-desc")
      : "updated-desc";
  const candidate = typeof raw.page === "string" ? Number(raw.page) : 1;
  const page = Number.isInteger(candidate) && candidate > 0 ? candidate : 1;
  const query = { q, sort, page };
  const initialData = await serverApi.listNotes(query);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Notes exemplar"
        title="Notes"
        description="A complete record workflow with searchable, shareable list state."
        actions={
          <Button asChild>
            <Link href="/examples/notes/new">
              <Icon className="size-4" name="plus" />
              New note
            </Link>
          </Button>
        }
      />
      <NotesController initialData={initialData} query={query} />
    </div>
  );
}
