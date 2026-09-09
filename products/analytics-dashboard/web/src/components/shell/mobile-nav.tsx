import { Link } from "@tanstack/react-router";
import { BarChart3, ChartNoAxesCombined, DatabaseZap, ListRestart, ShieldCheck } from "lucide-react";

const items = [
  { to: "/dashboards", label: "Dashboards", icon: ChartNoAxesCombined },
  { to: "/imports/new", label: "Ingest", icon: DatabaseZap },
  { to: "/runs", label: "Runs", icon: ListRestart },
  { to: "/explore", label: "Explore", icon: BarChart3 },
  { to: "/quality", label: "Quality", icon: ShieldCheck },
] as const;

export function MobileNav() {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {items.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeProps={{ className: "is-active" }}
          activeOptions={{ exact: to !== "/runs" }}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
