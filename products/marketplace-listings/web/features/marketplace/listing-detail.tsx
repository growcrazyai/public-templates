"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { api, ApiClientError, type Listing, type Seller } from "@/lib/api/client";
import { money } from "./listing-grid";

export function ListingDetail({ listing, seller }: { listing: Listing; seller: Seller }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError("");
    const data = new FormData(event.currentTarget);
    try {
      await api.createEnquiry({ listingId: listing.id, buyerName: String(data.get("buyerName")), buyerEmail: String(data.get("buyerEmail")), message: String(data.get("message")), offerCents: Math.round(Number(data.get("offer")) * 100) });
      toast({ title: "Enquiry sent", description: `${seller.name} can now review your message and offer.` });
      event.currentTarget.reset();
    } catch (caught) { setError(caught instanceof ApiClientError ? caught.message : "The enquiry could not be sent."); }
    finally { setPending(false); }
  }
  return <div className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(19rem,.65fr)]"><section><Image alt={listing.images[0]!.alt} className="aspect-[4/3] w-full rounded-xl bg-surface-raised object-cover" height={720} priority src={listing.images[0]!.path} width={960} /><div className="mt-6 flex flex-wrap items-start justify-between gap-5"><div><p className="text-xs font-bold uppercase tracking-widest text-accent-strong">{listing.category}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{listing.title}</h1></div><strong className="text-2xl">{money(listing.priceCents)}</strong></div><p className="mt-5 max-w-2xl leading-7 text-muted-foreground">{listing.description}</p><Link className="mt-6 inline-flex font-semibold text-accent-strong hover:underline" href={`/sellers/${seller.id}`}>Sold by {seller.name} · {seller.ratingAverage.toFixed(1)} from {seller.ratingCount} ratings</Link></section><aside className="h-fit rounded-xl border border-border bg-surface p-5"><h2 className="text-lg font-semibold">Ask about this piece</h2>{listing.status === "active" ? <form className="mt-5 grid gap-4" onSubmit={(event) => void submit(event)}><label className="field-stack"><span>Your name</span><input className="control" name="buyerName" required /></label><label className="field-stack"><span>Email</span><input className="control" name="buyerEmail" required type="email" /></label><label className="field-stack"><span>Message</span><textarea className="control min-h-28" minLength={10} name="message" required /></label><label className="field-stack"><span>Offer in pounds</span><input className="control" defaultValue={listing.priceCents / 100} min="1" name="offer" required step="1" type="number" /></label>{error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}<Button disabled={pending}>{pending ? "Sending enquiry…" : "Send enquiry"}</Button></form> : <p className="mt-4 rounded-lg bg-surface-raised p-4 text-sm text-muted-foreground">This listing is {listing.status} and is not accepting new enquiries.</p>}</aside></div>;
}
