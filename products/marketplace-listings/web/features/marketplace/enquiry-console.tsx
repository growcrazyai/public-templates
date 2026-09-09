"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { api, ApiClientError, type Enquiry } from "@/lib/api/client";
import { money } from "./listing-grid";

export function EnquiryConsole({ enquiries }: { enquiries: Enquiry[] }) {
  const [selected, setSelected] = useState<Enquiry | null>(null); const [pendingId, setPendingId] = useState(""); const [error, setError] = useState(""); const router = useRouter(); const toast = useToast();
  async function resolve(enquiry: Enquiry, status: "accepted" | "rejected") { setPendingId(enquiry.id); setError(""); try { await api.updateOffer(enquiry.id, { status, updatedAt: enquiry.updatedAt }); toast({ title: status === "accepted" ? "Offer accepted" : "Offer declined", description: status === "accepted" ? "The listing is now marked sold." : "The buyer can see the decision in the enquiry record." }); setSelected(null); router.refresh(); } catch (caught) { setError(caught instanceof ApiClientError ? caught.message : "The offer could not be updated."); } finally { setPendingId(""); } }
  return <><div className="space-y-4">{error ? <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive" role="alert">{error}</p> : null}{enquiries.length ? enquiries.map((enquiry) => <article className="rounded-xl border border-border bg-surface p-5" key={enquiry.id}><div className="flex flex-wrap items-start justify-between gap-4"><div><Link className="font-semibold hover:text-accent-strong" href={`/listings/${enquiry.listingId}`}>{enquiry.listingTitle}</Link><p className="mt-1 text-sm text-muted-foreground">{enquiry.buyerName} · {enquiry.buyerEmail}</p></div><div className="text-right"><strong>{money(enquiry.offerCents)}</strong><p className="mt-1 text-xs font-bold uppercase tracking-widest text-accent-strong">{enquiry.status}</p></div></div><p className="mt-4 max-w-2xl text-sm leading-6">{enquiry.message}</p>{enquiry.status === "pending" ? <div className="mt-5 flex gap-2"><Button disabled={pendingId === enquiry.id} onClick={() => setSelected(enquiry)}>Accept offer</Button><Button disabled={pendingId === enquiry.id} onClick={() => void resolve(enquiry, "rejected")} variant="secondary">Decline</Button></div> : null}</article>) : <section className="rounded-xl border border-dashed border-border p-10 text-center"><h2 className="text-xl font-semibold">No enquiries match</h2><p className="mt-2 text-muted-foreground">New buyer messages will appear here.</p></section>}</div><ConfirmDialog confirmLabel="Accept offer" description="Accepting marks the listing sold. Another seller session may have acted first, so the server checks the current listing state." onConfirm={() => selected ? void resolve(selected, "accepted") : undefined} onOpenChange={(open) => { if (!open) setSelected(null); }} open={Boolean(selected)} pending={Boolean(pendingId)} title="Accept this offer?" /></>;
}
