import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const [keys, usage] = await Promise.all([
    serverApi.listKeys(),
    serverApi.listUsage(),
  ]);
  const active = keys.data.filter((key) => key.status === "active");
  const requests = usage.data.reduce(
    (total, item) => total + item.requestCount,
    0,
  );
  const endpoints = new Set(
    usage.data.map((item) => `${item.method} ${item.endpoint}`),
  ).size;
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Developer workspace"
        title="Your API, from first key to latest call"
        description="Keep credentials, traffic, and the shipped contract close enough to answer operational questions without changing tools."
        actions={
          <Button asChild>
            <Link href="/keys">
              <Icon className="size-4" name="key" />
              Manage keys
            </Link>
          </Button>
        }
      />
      <section
        aria-label="Collection summary"
        className="border-border bg-border grid gap-px overflow-hidden rounded-xl border sm:grid-cols-3"
      >
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Active keys</p>
          <p className="mt-3 text-3xl font-semibold">{active.length}</p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">30-day requests</p>
          <p className="mt-3 text-3xl font-semibold">
            {requests.toLocaleString()}
          </p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Observed operations</p>
          <p className="mt-3 text-3xl font-semibold">{endpoints}</p>
        </div>
      </section>
      <section className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="border-border bg-surface rounded-xl border p-5 md:p-7">
          <p className="text-accent-strong text-xs font-bold tracking-widest uppercase">
            Credential activity
          </p>
          <h2 className="mt-3 text-xl font-semibold">Recently used keys</h2>
          <div className="divide-border mt-5 divide-y">
            {active
              .filter((key) => key.lastUsedAt)
              .slice(0, 4)
              .map((key) => (
                <Link
                  className="hover:text-accent-strong flex min-h-14 items-center justify-between gap-4 py-3"
                  href="/keys"
                  key={key.id}
                >
                  <span>
                    <b className="block">{key.name}</b>
                    <span className="text-muted-foreground text-xs">
                      {key.prefix}••••••••
                    </span>
                  </span>
                  <Icon className="size-4 shrink-0" name="chevron" />
                </Link>
              ))}
          </div>
        </div>
        <div className="border-border bg-accent-soft rounded-xl border p-5 md:p-7">
          <Icon className="text-accent-strong size-6" name="docs" />
          <h2 className="mt-5 text-xl font-semibold">Contract reference</h2>
          <p className="text-muted-foreground mt-2 text-sm leading-6">
            Browse the exact operations, response codes, examples, schemas, and
            bearer security committed with this product.
          </p>
          <Button asChild className="mt-6" variant="secondary">
            <Link href="/docs">Open API docs</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
