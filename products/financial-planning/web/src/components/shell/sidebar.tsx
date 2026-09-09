import { Link } from "@tanstack/react-router";
import {
  Braces,
  CalendarClock,
  PanelLeftClose,
  PanelLeftOpen,
  CircleGauge,
  FileSpreadsheet,
  DatabaseZap,
  FlaskConical,
  ListRestart,
  ReceiptText,
  Settings2,
  ShieldCheck,
} from "lucide-react";

const navigation = [
  { to: "/budgets", label: "Budgets", icon: CircleGauge },
  { to: "/forecast", label: "Forecast", icon: CalendarClock },
  { to: "/reports", label: "Reports", icon: FileSpreadsheet },
  { to: "/imports/new", label: "Ingest", icon: DatabaseZap },
  { to: "/runs", label: "Runs", icon: ListRestart },
  { to: "/explore", label: "Transactions", icon: ReceiptText },
  { to: "/quality", label: "Quality", icon: ShieldCheck },
  { to: "/settings", label: "Settings", icon: Settings2 },
] as const;

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside className="sidebar">
      <Link className="brand" to="/">
        <span>
          <Braces aria-hidden="true" />
        </span>
        <strong className="sidebar-label">Plinth</strong>
        <small className="sidebar-label">plans from actuals</small>
      </Link>
      <nav aria-label="Primary navigation">
        {navigation.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeProps={{ className: "is-active" }}
            activeOptions={{ exact: to !== "/runs" }}
          >
            <Icon aria-hidden="true" />
            <span className="sidebar-label">{label}</span>
          </Link>
        ))}
      </nav>
      <Link className="gallery-link" to="/dev/states">
        <FlaskConical aria-hidden="true" /> <span className="sidebar-label">State gallery</span>
      </Link>
      <button
        className="sidebar-toggle"
        onClick={onToggle}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        <span className="sidebar-label">Collapse</span>
      </button>
    </aside>
  );
}
