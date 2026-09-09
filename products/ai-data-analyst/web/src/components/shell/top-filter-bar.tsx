import { Link } from "@tanstack/react-router";
import { CalendarRange, Database, MessageSquareText, Plus } from "lucide-react";

export function TopFilterBar() {
  return (
    <div className="top-filter">
      <div className="top-context">
        <Database aria-hidden="true" />
        <span>Accepted event record</span>
        <strong>UTC</strong>
      </div>
      <Link
        className="period-link"
        to="/explore"
        search={{ start: "2026-06-01", end: "2026-08-29", sort: "newest" }}
      >
        <CalendarRange aria-hidden="true" /> Last seeded 90 days
      </Link>
      <Link className="button button-small" to="/imports/new">
        <Plus aria-hidden="true" /> Import CSV
      </Link>
      <Link className="button button-small top-ask-button" to="/ask">
        <MessageSquareText aria-hidden="true" /> Ask data
      </Link>
    </div>
  );
}
