import { Link } from "@tanstack/react-router";
import { CalendarRange, Database, Plus } from "lucide-react";

export function TopFilterBar() {
  return (
    <div className="top-filter">
      <div className="top-context">
        <Database aria-hidden="true" />
        <span>Posted financial record</span>
        <strong>UTC</strong>
      </div>
      <Link
        className="period-link"
        to="/reports"
      >
        <CalendarRange aria-hidden="true" /> August 2026 close
      </Link>
      <Link className="button button-small" to="/imports/new">
        <Plus aria-hidden="true" /> Import actuals
      </Link>
    </div>
  );
}
