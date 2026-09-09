import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, CalendarRange, PanelsTopLeft } from "lucide-react";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";

const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export function DashboardsPage() {
  const dashboards = useQuery({ queryKey: ["dashboards"], queryFn: api.dashboards });
  if (dashboards.isPending) return <Skeleton rows={5} label="Loading dashboards" />;
  if (dashboards.isError) return <ErrorState retry={() => void dashboards.refetch()} />;
  return (
    <div className="page-stack dashboards-index">
      <header className="page-intro dashboard-index-intro">
        <div>
          <p className="eyebrow">Saved views</p>
          <h1>Numbers with a remembered point of view.</h1>
        </div>
        <p>Three decision-ready views keep period, channel, region, and metric order together.</p>
      </header>
      <section className="dashboard-ledger" aria-label="Saved dashboards">
        {dashboards.data.data.map((dashboard, index) => (
          <a href={`/dashboards/${dashboard.id}`} key={dashboard.id} className="dashboard-ledger-row">
            <span className="dashboard-ordinal">0{index + 1}</span>
            <span>
              <strong>{dashboard.name}</strong>
              <small>{dashboard.description}</small>
            </span>
            <span className="dashboard-period">
              <CalendarRange aria-hidden="true" />
              {date.format(new Date(dashboard.start))}—{date.format(new Date(dashboard.end))}
            </span>
            <span className="dashboard-scope">
              {dashboard.channel ?? "Every channel"} · {dashboard.region ?? "Every region"}
            </span>
            <ArrowUpRight aria-hidden="true" />
          </a>
        ))}
      </section>
      <aside className="dashboard-index-note">
        <PanelsTopLeft aria-hidden="true" />
        <p><strong>Saved server-side.</strong> Open the same view later and its filters, comparison, and chart order remain intact.</p>
      </aside>
    </div>
  );
}
