import { render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  GuardedRoute,
  RequireRole,
  SessionProvider,
} from "@/features/auth/session";
import { PlanCard, SubscriptionStatus } from "@/features/billing/billing";
import type { Plan, Subscription } from "@/lib/api/client";

const authenticated = {
  data: {
    user: {
      id: "65c000000000000000000001",
      name: "Mira Chen",
      email: "owner@example.test",
      state: "verified",
      activeOrganizationId: "65b000000000000000000001",
      createdAt: "2026-06-10T09:00:00.000Z",
    },
    session: {
      id: "65d000000000000000000001",
      expiresAt: "2026-09-10T09:00:00.000Z",
      current: true,
    },
  },
};
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("SaaS mounted states", () => {
  it("keeps protected content hidden from a guest", async () => {
    server.use(
      http.get("*/api/auth/session", () =>
        HttpResponse.json(
          {
            error: {
              code: "AUTH_REQUIRED",
              message: "Sign in to continue.",
              requestId: "req_guest",
            },
          },
          { status: 401 },
        ),
      ),
    );
    render(
      <SessionProvider>
        <GuardedRoute>
          <p>Private workspace</p>
        </GuardedRoute>
      </SessionProvider>,
    );
    expect(
      await screen.findByRole("heading", {
        name: "Sign in to open this workspace",
      }),
    ).toBeVisible();
    expect(screen.queryByText("Private workspace")).not.toBeInTheDocument();
  });

  it("shows protected content and the real plan action to a verified account", async () => {
    server.use(
      http.get("*/api/auth/session", () => HttpResponse.json(authenticated)),
    );
    const plan: Plan = {
      id: "team",
      name: "Team",
      monthlyPrice: 1800,
      yearlyPrice: 18000,
      seatLimit: 10,
      features: ["Team sharing"],
    };
    render(
      <SessionProvider>
        <GuardedRoute>
          <p>Private workspace</p>
          <PlanCard plan={plan} interval="monthly" />
        </GuardedRoute>
      </SessionProvider>,
    );
    expect(await screen.findByText("Private workspace")).toBeVisible();
    expect(screen.getByRole("button", { name: "Choose Team" })).toBeEnabled();
    expect(screen.getByText("$18")).toBeVisible();
  });

  it("refuses an owner-level action for a viewer", () => {
    render(
      <RequireRole role="viewer" atLeast="admin">
        <button>Invite member</button>
      </RequireRole>,
    );
    expect(screen.getByText("Permission required")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Invite member" }),
    ).not.toBeInTheDocument();
  });

  it("renders an actionable past-due subscription state", () => {
    const subscription: Subscription = {
      organizationId: "65b000000000000000000001",
      planId: "scale",
      status: "past_due",
      interval: "yearly",
      renewsAt: null,
      usage: { seats: 3, seatLimit: 50 },
      lastEventAt: "2026-09-02T10:00:00.000Z",
    };
    render(<SubscriptionStatus subscription={subscription} />);
    expect(screen.getByText("past due")).toBeVisible();
    expect(screen.getByText("scale")).toBeVisible();
  });
});
