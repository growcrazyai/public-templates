import { Link } from "@tanstack/react-router";
import { CalendarClock, CircleGauge, DatabaseZap, FileSpreadsheet, ReceiptText } from "lucide-react";

const items = [
  { to: "/budgets", label: "Budgets", icon: CircleGauge },
  { to: "/forecast", label: "Forecast", icon: CalendarClock },
  { to: "/reports", label: "Reports", icon: FileSpreadsheet },
  { to: "/imports/new", label: "Ingest", icon: DatabaseZap },
  { to: "/explore", label: "Actuals", icon: ReceiptText },
] as const;

export function MobileNav() {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {items.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeProps={{ className: "is-active" }}
          activeOptions={{ exact: true }}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
