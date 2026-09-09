"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { api, type CreateActivityInput } from "@/lib/api/client";

export function ActivityComposer({ recordType, recordId }: { recordType: CreateActivityInput["recordType"]; recordId: string }) {
  const [kind, setKind] = useState<CreateActivityInput["kind"]>("call"); const [summary, setSummary] = useState(""); const router = useRouter(); const toast = useToast();
  const mutation = useMutation({ mutationFn: () => api.createActivity({ recordType, recordId, kind, summary, actorName: "Morgan Lee" }) });
  async function submit(event: React.FormEvent) { event.preventDefault(); if (summary.trim().length < 5) return; try { await mutation.mutateAsync(); setSummary(""); toast({ title: `${label(kind)} logged`, description: "The record timeline has been updated." }); router.refresh(); } catch {} }
  return <form className="rounded-xl border border-border bg-surface p-5" onSubmit={(event) => void submit(event)}><h2 className="font-semibold">Log follow-up</h2><div className="mt-4 grid gap-3"><label className="sr-only" htmlFor={`activity-kind-${recordId}`}>Activity kind</label><select className="control" id={`activity-kind-${recordId}`} onChange={(event) => setKind(event.target.value as CreateActivityInput["kind"])} value={kind}><option value="call">Call</option><option value="email">Email</option><option value="note">Note</option></select><label className="sr-only" htmlFor={`activity-summary-${recordId}`}>Follow-up summary</label><Textarea id={`activity-summary-${recordId}`} maxLength={500} onChange={(event) => setSummary(event.target.value)} placeholder="What happened, and what comes next?" value={summary} /><Button disabled={mutation.isPending || summary.trim().length < 5} type="submit">{mutation.isPending ? "Logging" : `Log ${kind}`}</Button>{mutation.isError ? <p className="text-sm text-destructive">The activity was not saved. Your summary is still here.</p> : null}</div></form>;
}
function label(value: string) { return `${value[0]!.toUpperCase()}${value.slice(1)}`; }
