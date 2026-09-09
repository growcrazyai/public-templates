import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import type { Company, Contact } from "@/lib/api/client";
import type { components } from "@/lib/api/generated/schema";

type PageInfo = components["schemas"]["PageInfo"];

export function RecordFilters({ kind, q, sort }: { kind: "contacts" | "companies"; q: string; sort: string }) {
  return <form className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-[minmax(12rem,1fr)_12rem_auto]" method="get">
    <div className="relative"><label className="sr-only" htmlFor={`${kind}-search`}>Search {kind}</label><Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" name="search" /><Input className="pl-10" defaultValue={q} id={`${kind}-search`} name="q" placeholder={`Search ${kind}`} /></div>
    <label className="sr-only" htmlFor={`${kind}-sort`}>Sort {kind}</label><select className="control" defaultValue={sort} id={`${kind}-sort`} name="sort"><option value="name-asc">Name A to Z</option><option value="name-desc">Name Z to A</option><option value="updated-desc">Recently updated</option></select>
    <Button type="submit" variant="secondary">Apply</Button>
  </form>;
}

export function ContactsTable({ contacts, pageInfo, q, sort }: { contacts: Contact[]; pageInfo: PageInfo; q: string; sort: string }) {
  return <RecordTable count={`${pageInfo.total} contacts`} pageInfo={pageInfo} href={(page) => `/contacts?q=${encodeURIComponent(q)}&sort=${sort}&page=${page}`}>
    {contacts.map((item) => <Link className="grid gap-2 px-4 py-4 hover:bg-surface-raised md:grid-cols-[minmax(0,1fr)_minmax(10rem,0.7fr)_10rem] md:items-center md:px-5" href={`/contacts/${item.id}`} key={item.id}><span><strong className="block font-semibold">{item.name}</strong><span className="mt-1 block text-sm text-muted-foreground">{item.title}</span></span><span className="text-sm text-muted-foreground">{item.companyName}</span><span className="text-sm text-muted-foreground">{item.ownerName}</span></Link>)}
  </RecordTable>;
}

export function CompaniesTable({ companies, pageInfo, q, sort }: { companies: Company[]; pageInfo: PageInfo; q: string; sort: string }) {
  return <RecordTable count={`${pageInfo.total} companies`} pageInfo={pageInfo} href={(page) => `/companies?q=${encodeURIComponent(q)}&sort=${sort}&page=${page}`}>
    {companies.map((item) => <Link className="grid gap-2 px-4 py-4 hover:bg-surface-raised md:grid-cols-[minmax(0,1fr)_10rem_8rem] md:items-center md:px-5" href={`/companies/${item.id}`} key={item.id}><span><strong className="block font-semibold">{item.name}</strong><span className="mt-1 block text-sm text-muted-foreground">{item.domain}</span></span><span className="text-sm text-muted-foreground">{item.industry}</span><span className="text-sm text-muted-foreground">{item.city}</span></Link>)}
  </RecordTable>;
}

function RecordTable({ count, pageInfo, href, children }: { count: string; pageInfo: PageInfo; href: (page: number) => string; children: React.ReactNode }) {
  return <section className="space-y-4"><div className="flex justify-between text-sm text-muted-foreground"><p>{count}</p><p>Page {pageInfo.page} of {Math.max(1, Math.ceil(pageInfo.total / pageInfo.pageSize))}</p></div><div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">{children}</div><nav aria-label="Record pages" className="flex justify-end gap-2">{pageInfo.page > 1 ? <Button asChild variant="secondary"><Link href={href(pageInfo.page - 1)}>Previous</Link></Button> : null}{pageInfo.hasNext ? <Button asChild variant="secondary"><Link href={href(pageInfo.page + 1)}>Next</Link></Button> : null}</nav></section>;
}
