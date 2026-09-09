import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { z } from "zod";
import { DataAppShell } from "../components/shell/data-app-shell";
import { ErrorState } from "../components/states/error-state";
import { StateGallery } from "../dev/state-gallery";
import { BudgetsPage } from "../features/budgets/budgets-page";
import { EventDetailPage } from "../features/explore/event-detail-page";
import { ExplorePage } from "../features/explore/explore-page";
import { IngestPage } from "../features/ingest/ingest-page";
import { ForecastPage } from "../features/forecasts/forecast-page";
import { OverviewPage } from "../features/overview/overview-page";
import { QualityPage } from "../features/quality/quality-page";
import { ReportsPage } from "../features/reports/reports-page";
import { RunDetailPage } from "../features/runs/run-detail-page";
import { RunsPage } from "../features/runs/runs-page";
import { SettingsPage } from "../features/settings/settings-page";

const rootRoute = createRootRoute({
  component: DataAppShell,
  notFoundComponent: () => (
    <div className="route-state">
      <p className="eyebrow">404</p>
      <h1>That analytical view does not exist.</h1>
      <p>The accepted record is intact. Return to the populated overview.</p>
      <a className="button" href="/">
        Return to overview
      </a>
    </div>
  ),
  errorComponent: ({ reset }) => (
    <div className="route-state">
      <ErrorState title="This view could not be rendered" retry={reset} />
    </div>
  ),
});
const overviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: BudgetsPage,
});
const overviewNamedRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/overview",
  component: OverviewPage,
});
const ingestRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ingest",
  component: IngestPage,
});
const importRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/imports/new",
  component: IngestPage,
});
const budgetsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/budgets", component: BudgetsPage });
const forecastRoute = createRoute({ getParentRoute: () => rootRoute, path: "/forecast", component: ForecastPage });
const reportsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/reports", component: ReportsPage });
const runsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/runs",
  component: RunsPage,
});
const runRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/runs/$runId",
  component: () => <RunDetailPage runId={runRoute.useParams().runId} />,
});
const exploreSearch = z.object({
  start: z.string().date().optional().catch("2025-09-01"),
  end: z.string().date().optional().catch("2026-08-31"),
  category: z.enum(["salary", "consulting", "housing", "groceries", "transport", "utilities", "insurance", "software", "travel"]).optional().catch(undefined),
  account: z.enum(["operating", "reserve"]).optional().catch(undefined),
  sort: z.enum(["newest", "oldest", "amount_desc", "amount_asc"]).optional().catch("newest"),
});
const exploreRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/explore",
  validateSearch: (search) => exploreSearch.parse(search),
  component: ExplorePage,
});
const eventRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/transactions/$eventId",
  component: () => <EventDetailPage eventId={eventRoute.useParams().eventId} />,
});
const qualityRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/quality",
  component: QualityPage,
});
const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsPage,
});
const galleryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dev/states",
  component: StateGallery,
});
const routeTree = rootRoute.addChildren([
  overviewRoute,
  overviewNamedRoute,
  ingestRoute,
  importRoute,
  budgetsRoute,
  forecastRoute,
  reportsRoute,
  runsRoute,
  runRoute,
  exploreRoute,
  eventRoute,
  qualityRoute,
  settingsRoute,
  galleryRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
