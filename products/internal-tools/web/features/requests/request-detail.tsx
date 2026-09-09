"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useToast } from "@/components/ui/toast";
import { ApiClientError, type InternalRequest } from "@/lib/api/client";

import { useTransitionRequest } from "./use-requests";

const nextActions = {
  draft: ["submit"], submitted: ["approve", "reject"], approved: ["archive"], rejected: ["archive"], archived: [],
} as const;

export function RequestDetail({ request }: { request: InternalRequest }) {
  const [conflict, setConflict] = useState<string | null>(null);
  const mutation = useTransitionRequest(request.id);
  const router = useRouter();
  const toast = useToast();

  async function transition(action: "submit" | "approve" | "reject" | "archive") {
    setConflict(null);
    const isDecision = action === "approve" || action === "reject";
    try {
      await mutation.mutateAsync({ action, actorId: isDecision ? request.approver.id : `requester-${request.id}`, actorName: isDecision ? request.approver.name : request.requesterName, note: action === "submit" ? "Submitted from request detail." : `${label(action)} in the approver view.` });
      toast({ title: `${label(action)} request`, description: "The status and audit trail are up to date." });
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 409) setConflict(error.message);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <article className="rounded-xl border border-border bg-surface p-5 md:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div><span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold capitalize text-accent-strong">{request.status}</span><h2 className="mt-3 text-2xl font-semibold">{request.title}</h2><p className="mt-2 text-sm text-muted-foreground">{request.requesterName} · {request.costCenter}</p></div>
          <span className="text-sm font-semibold capitalize">{request.type} request</span>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="sm:col-span-2"><h3 className="text-sm font-semibold">Business reason</h3><p className="mt-2 whitespace-pre-wrap leading-7 text-muted-foreground">{request.description}</p></div>
          <Meta label="Approver" value={request.approver.name} />
          <Meta label="Expected amount" value={request.amount === undefined ? "Not applicable" : new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(request.amount)} />
        </div>
        {conflict ? <div className="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 p-4"><p className="font-semibold text-destructive">The request changed</p><p className="mt-1 text-sm text-destructive">{conflict}</p><Button className="mt-3" onClick={() => router.refresh()} variant="secondary">Load current status</Button></div> : null}
        {mutation.isError && !conflict ? <p className="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">The action could not be completed. The request is unchanged.</p> : null}
        {nextActions[request.status].length ? <div className="mt-7 flex flex-wrap gap-3 border-t border-border pt-5">{nextActions[request.status].map((action) => <Button disabled={mutation.isPending} key={action} onClick={() => void transition(action)} variant={action === "reject" ? "destructive" : action === "archive" ? "secondary" : "primary"}><Icon className="size-4" name={action === "approve" ? "check" : action === "reject" ? "x" : action === "archive" ? "file" : "chevron"} />{mutation.isPending ? "Updating" : label(action)}</Button>)}</div> : null}
      </article>
      <aside className="rounded-xl border border-border bg-surface p-5" aria-labelledby="activity-heading">
        <h2 className="font-semibold" id="activity-heading">Activity</h2>
        <ol className="mt-5 space-y-5 border-l border-border pl-5">
          {request.auditTrail.toReversed().map((entry) => <li className="relative" key={entry.id}><span className="absolute -left-[1.55rem] top-1 size-2.5 rounded-full border-2 border-surface bg-accent" /><p className="text-sm font-semibold capitalize">{entry.action}</p><p className="mt-1 text-sm text-muted-foreground">{entry.actorName}</p><time className="mt-1 block text-xs text-muted-foreground" dateTime={entry.occurredAt}>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.occurredAt))}</time>{entry.note ? <p className="mt-2 text-sm leading-6">{entry.note}</p> : null}</li>)}
        </ol>
      </aside>
    </div>
  );
}

function Meta({ label: title, value }: { label: string; value: string }) { return <div><p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{title}</p><p className="mt-2 font-medium">{value}</p></div>; }
function label(value: string) { return `${value[0]!.toUpperCase()}${value.slice(1)}`; }
