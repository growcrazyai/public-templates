import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { z } from "zod";
import { DataAppShell } from "../components/shell/data-app-shell";
import { ErrorState } from "../components/states/error-state";
import { StateGallery } from "../dev/state-gallery";
import { DashboardPage } from "../features/dashboards/dashboard-page";
import { DashboardsPage } from "../features/dashboards/dashboards-page";
import { EventDetailPage } from "../features/explore/event-detail-page";
import { ExplorePage } from "../features/explore/explore-page";
import { IngestPage } from "../features/ingest/ingest-page";
import { MetricPage } from "../features/metrics/metric-page";
import { OverviewPage } from "../features/overview/overview-page";
import { QualityPage } from "../features/quality/quality-page";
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
  component: DashboardsPage,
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
const dashboardsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboards",
  component: DashboardsPage,
});
const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboards/$dashboardId",
  component: () => <DashboardPage dashboardId={dashboardRoute.useParams().dashboardId} />,
});
const metricRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/metrics/$metric",
  component: () => (
    <MetricPage
      metric={z.enum(["sessions", "signups", "orders", "revenue"]).parse(metricRoute.useParams().metric)}
    />
  ),
});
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
  q: z.string().max(120).optional(),
  category: z.enum(["handoff", "inspection", "repair", "review"]).optional().catch(undefined),
  region: z.enum(["north", "south", "west"]).optional().catch(undefined),
  sort: z.enum(["newest", "oldest", "value_desc", "value_asc"]).optional().catch("newest"),
  start: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
  end: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
});
const exploreRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/explore",
  validateSearch: (search) => exploreSearch.parse(search),
  component: ExplorePage,
});
const eventRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/events/$eventId",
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
  dashboardsRoute,
  dashboardRoute,
  metricRoute,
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
