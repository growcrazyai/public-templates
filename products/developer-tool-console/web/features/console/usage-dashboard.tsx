"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/shell/page-header";
import type { ApiKey, UsageRecord } from "@/lib/api/client";

export function UsageDashboard({
  keys,
  usage,
}: {
  keys: ApiKey[];
  usage: UsageRecord[];
}) {
  const active =
    keys.find((key) => key.status === "active" && key.lastUsedAt) ?? keys[0];
  const [keyId, setKeyId] = useState(active?.id ?? "all");
  const filtered = useMemo(
    () =>
      keyId === "all" ? usage : usage.filter((item) => item.keyId === keyId),
    [keyId, usage],
  );
  const dates = [...new Set(usage.map((item) => item.date))].toSorted();
  const daily = dates.map((date) => ({
    date,
    count: filtered
      .filter((item) => item.date === date)
      .reduce((sum, item) => sum + item.requestCount, 0),
  }));
  const maximum = Math.max(1, ...daily.map((item) => item.count));
  const endpoints = [
    ...new Set(filtered.map((item) => `${item.method} ${item.endpoint}`)),
  ]
    .map((label) => ({
      label,
      count: filtered
        .filter((item) => `${item.method} ${item.endpoint}` === label)
        .reduce((sum, item) => sum + item.requestCount, 0),
    }))
    .toSorted((a, b) => b.count - a.count);
  const total = daily.reduce((sum, item) => sum + item.count, 0);
  const selected = keys.find((key) => key.id === keyId);
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Traffic"
        title="Usage"
        description="Inspect request volume by credential and endpoint across the seeded thirty-day window."
      />
      <section className="border-border bg-surface flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-muted-foreground text-sm">Requests in view</p>
          <p className="mt-2 text-4xl font-semibold tabular-nums">
            {total.toLocaleString()}
          </p>
          <p className="text-muted-foreground mt-2 text-sm">
            {selected ? selected.name : "All issued keys"} · {dates.at(0)} to{" "}
            {dates.at(-1)}
          </p>
        </div>
        <label className="grid gap-2 text-sm font-semibold">
          Credential
          <select
            className="control min-w-64"
            onChange={(event) => setKeyId(event.target.value)}
            value={keyId}
          >
            <option value="all">All issued keys</option>
            {keys.map((key) => (
              <option key={key.id} value={key.id}>
                {key.name}
              </option>
            ))}
          </select>
        </label>
      </section>
      <section
        className="border-border bg-surface rounded-xl border p-5 md:p-7"
        aria-labelledby="daily-usage"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold" id="daily-usage">
            Daily requests
          </h2>
          <p className="text-muted-foreground text-sm">30 days</p>
        </div>
        <div
          className="mt-6 flex h-52 items-end gap-1"
          role="img"
          aria-label={`Bar chart of ${total} requests across thirty days`}
        >
          {daily.map((item, index) => (
            <div
              className="group relative flex h-full min-w-0 flex-1 items-end"
              key={item.date}
            >
              <div
                className="bg-accent hover:bg-accent-strong w-full rounded-t transition-colors"
                style={{
                  height: `${Math.max(2, (item.count / maximum) * 100)}%`,
                }}
              >
                <span className="sr-only">
                  {item.date}: {item.count} requests
                </span>
              </div>
              {index % 7 === 0 ? (
                <span className="text-muted-foreground absolute -bottom-6 left-0 text-[10px]">
                  {item.date.slice(5)}
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </section>
      <section className="border-border bg-surface overflow-hidden rounded-xl border">
        <div className="border-border border-b px-5 py-4">
          <h2 className="font-semibold">Endpoint totals</h2>
        </div>
        {endpoints.length ? (
          <div className="divide-border divide-y">
            {endpoints.map((endpoint) => (
              <div
                className="flex items-center justify-between gap-6 px-5 py-4"
                key={endpoint.label}
              >
                <code className="text-sm">{endpoint.label}</code>
                <span className="font-semibold tabular-nums">
                  {endpoint.count.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground p-6 text-sm">
            This key has not sent a request in the selected period.
          </p>
        )}
      </section>
    </div>
  );
}
