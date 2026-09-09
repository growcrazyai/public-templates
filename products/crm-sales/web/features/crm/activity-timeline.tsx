import { Icon } from "@/components/ui/icon";
import type { Activity } from "@/lib/api/client";

export function ActivityTimeline({ activities, title = "Recent activity" }: { activities: Activity[]; title?: string }) {
  return <section className="rounded-xl border border-border bg-surface p-5" aria-labelledby="activity-heading"><h2 className="font-semibold" id="activity-heading">{title}</h2>{activities.length ? <ol className="mt-5 space-y-5 border-l border-border pl-5">{activities.map((item) => <li className="relative" key={item.id}><span className="absolute -left-6 top-1 grid size-3 place-items-center rounded-full bg-accent"><Icon className="size-2 text-accent-foreground" name={item.kind === "call" ? "phone" : item.kind === "email" ? "mail" : "notes"} /></span><p className="text-sm leading-6">{item.summary}</p><p className="mt-1 text-xs text-muted-foreground">{item.actorName} · <time dateTime={item.occurredAt}>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(item.occurredAt))}</time></p></li>)}</ol> : <p className="mt-4 text-sm text-muted-foreground">No activity has been recorded for this item.</p>}</section>;
}
