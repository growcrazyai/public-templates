import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const conversations = await serverApi.listConversations();
  const completed = conversations.data.filter((conversation) => conversation.status === "complete").length;
  const totalTokens = conversations.data.reduce((total, conversation) => total + conversation.usage.totalTokens, 0);
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Workspace" title="Answers that keep their context" description="Return to past conversations, continue a useful thread, or start with a clean prompt." actions={<Button asChild><Link href="/chat"><Icon className="size-4" name="plus" />New conversation</Link></Button>} />
      <section aria-label="Collection summary" className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Saved conversations</p><p className="mt-3 text-3xl font-semibold">{conversations.data.length}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Completed answers</p><p className="mt-3 text-3xl font-semibold">{completed}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Tokens in this fixture</p><p className="mt-3 text-3xl font-semibold">{totalTokens}</p></div>
      </section>
      <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Continue working</p>
        <h2 className="mt-3 text-xl font-semibold">Recent conversations</h2>
        <div className="mt-5 divide-y divide-border">
          {conversations.data.slice(0, 4).map((conversation) => <Link className="flex min-h-14 items-center justify-between gap-4 py-3 hover:text-accent-strong" href={`/chat/${conversation.id}`} key={conversation.id}><span className="min-w-0"><span className="block truncate font-medium">{conversation.title}</span><span className="mt-1 block text-xs capitalize text-muted-foreground">{conversation.status.replace("_", " ")}</span></span><Icon className="size-4 shrink-0" name="chevron" /></Link>)}
        </div>
      </section>
    </div>
  );
}
