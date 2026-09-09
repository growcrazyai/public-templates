"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { ApiClientError, api, type Deal } from "@/lib/api/client";
import { money } from "./deal-board";

const next: Record<Deal["stage"], Deal["stage"][]> = { lead: ["qualified"], qualified: ["proposal"], proposal: ["won", "lost"], won: [], lost: [] };

export function DealDetail({ deal }: { deal: Deal }) {
  const [conflict, setConflict] = useState<string | null>(null); const [confirmingLost, setConfirmingLost] = useState(false); const router = useRouter(); const toast = useToast();
  const mutation = useMutation({ mutationFn: (stage: Deal["stage"]) => api.changeDealStage(deal.id, { stage, updatedAt: deal.updatedAt, actorName: "Avery Stone" }) });
  async function move(stage: Deal["stage"]) { setConflict(null); try { await mutation.mutateAsync(stage); setConfirmingLost(false); toast({ title: `Moved to ${stage}`, description: "The deal and activity timeline are up to date." }); router.refresh(); } catch (error) { if (error instanceof ApiClientError && error.status === 409) setConflict(error.message); } }
  return <><article className="rounded-xl border border-border bg-surface p-5 md:p-7"><div className="flex flex-wrap justify-between gap-4 border-b border-border pb-5"><div><span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold capitalize text-accent-strong">{deal.stage}</span><h2 className="mt-3 text-2xl font-semibold">{deal.name}</h2><p className="mt-2 text-muted-foreground"><Link className="hover:text-accent-strong" href={`/companies/${deal.companyId}`}>{deal.companyName}</Link> · <Link className="hover:text-accent-strong" href={`/contacts/${deal.contactId}`}>{deal.contactName}</Link></p></div><p className="text-3xl font-semibold">{money(deal.value)}</p></div><dl className="mt-6 grid gap-5 sm:grid-cols-3"><Item term="Owner" value={deal.ownerName} /><Item term="Expected close" value={new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(`${deal.expectedClose}T00:00:00Z`))} /><Item term="Last updated" value={new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(deal.updatedAt))} /></dl>{next[deal.stage].length ? <div className="mt-7 flex flex-wrap gap-3 border-t border-border pt-5">{next[deal.stage].map((stage) => <Button disabled={mutation.isPending} key={stage} onClick={() => stage === "lost" ? setConfirmingLost(true) : void move(stage)} variant={stage === "lost" ? "destructive" : "primary"}>{mutation.isPending ? "Updating" : `Move to ${stage}`}</Button>)}</div> : null}{conflict ? <div className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 p-4"><p className="font-semibold text-destructive">Pipeline changed</p><p className="mt-1 text-sm text-destructive">{conflict}</p><Button className="mt-3" onClick={() => router.refresh()} variant="secondary">Load current deal</Button></div> : null}{mutation.isError && !conflict ? <p className="mt-5 text-sm text-destructive">The stage could not be changed. The current deal is unchanged.</p> : null}</article><ConfirmDialog confirmLabel="Mark deal lost" description="This closes the opportunity as lost and records the decision in its activity timeline." onConfirm={() => void move("lost")} onOpenChange={setConfirmingLost} open={confirmingLost} pending={mutation.isPending} title="Mark this deal as lost?" /></>;
}
function Item({ term, value }: { term: string; value: string }) { return <div><dt className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{term}</dt><dd className="mt-2 font-medium">{value}</dd></div>; }
