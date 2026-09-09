import { Link } from "@tanstack/react-router";
import { CalendarRange, Database, Plus } from "lucide-react";

export function TopFilterBar() {
  return (
    <div className="top-filter">
      <div className="top-context">
        <Database aria-hidden="true" />
        <span>Business metric record</span>
        <strong>UTC</strong>
      </div>
      <Link
        className="period-link"
        to="/dashboards/$dashboardId"
        params={{ dashboardId: "dashboard-executive" }}
      >
        <CalendarRange aria-hidden="true" /> Executive pulse · 30 days
      </Link>
      <Link className="button button-small" to="/imports/new">
        <Plus aria-hidden="true" /> Import metrics
      </Link>
    </div>
  );
}
