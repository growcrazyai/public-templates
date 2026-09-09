import Link from "next/link";

import type { Company, Contact, Deal } from "@/lib/api/client";
import { money } from "./deal-board";

export function ContactDetail({ contact, deals }: { contact: Contact; deals: Deal[] }) {
  return <article className="rounded-xl border border-border bg-surface p-5 md:p-7"><h2 className="text-2xl font-semibold">{contact.name}</h2><p className="mt-2 text-muted-foreground">{contact.title} at <Link className="font-medium text-accent-strong" href={`/companies/${contact.companyId}`}>{contact.companyName}</Link></p><dl className="mt-7 grid gap-5 sm:grid-cols-2"><Item term="Email" value={contact.email} /><Item term="Phone" value={contact.phone} /><Item term="Owner" value={contact.ownerName} /><Item term="Open relationship" value={`${deals.length} related deals`} /></dl><RelatedDeals deals={deals} /></article>;
}

export function CompanyDetail({ company, contacts, deals }: { company: Company; contacts: Contact[]; deals: Deal[] }) {
  return <article className="rounded-xl border border-border bg-surface p-5 md:p-7"><h2 className="text-2xl font-semibold">{company.name}</h2><p className="mt-2 text-muted-foreground">{company.domain}</p><dl className="mt-7 grid gap-5 sm:grid-cols-3"><Item term="Industry" value={company.industry} /><Item term="Team size" value={`${company.employeeCount} people`} /><Item term="Location" value={company.city} /></dl><section className="mt-8 border-t border-border pt-6"><h3 className="font-semibold">Contacts</h3><div className="mt-3 flex flex-wrap gap-2">{contacts.map((contact) => <Link className="button-secondary" href={`/contacts/${contact.id}`} key={contact.id}>{contact.name}</Link>)}</div></section><RelatedDeals deals={deals} /></article>;
}

function RelatedDeals({ deals }: { deals: Deal[] }) { return <section className="mt-8 border-t border-border pt-6"><h3 className="font-semibold">Related deals</h3><div className="mt-3 divide-y divide-border">{deals.map((deal) => <Link className="flex min-h-12 items-center justify-between gap-3 py-2 hover:text-accent-strong" href={`/deals/${deal.id}`} key={deal.id}><span>{deal.name}</span><span className="text-sm font-semibold">{money(deal.value)}</span></Link>)}</div></section>; }
function Item({ term, value }: { term: string; value: string }) { return <div><dt className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{term}</dt><dd className="mt-2 font-medium">{value}</dd></div>; }
