import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import { ApiDocs } from "@/features/console/api-docs";
import { KeysConsole } from "@/features/console/keys-console";
import { UsageDashboard } from "@/features/console/usage-dashboard";
import type { ApiKey, UsageRecord } from "@/lib/api/client";

const key: ApiKey = {
  id: "78a000000000000000000001",
  name: "Production read path",
  prefix: "sk_live_prod",
  scopes: ["profile:read", "usage:read"],
  status: "active",
  createdAt: "2026-07-18T10:00:00.000Z",
  lastUsedAt: "2026-09-03T08:42:00.000Z",
  rotatedAt: null,
  revokedAt: null,
};
const pageInfo = { page: 1, pageSize: 2, total: 2, hasNext: false };
const response = (body: unknown, ok = true, status = 200) =>
  Promise.resolve({ ok, status, json: async () => body } as Response);

afterEach(() => vi.restoreAllMocks());

describe("developer console", () => {
  it("creates a scoped key and keeps its secret in a deliberate one-time reveal", async () => {
    const created = {
      key: {
        ...key,
        id: "78a000000000000000000006",
        name: "Release verification",
        lastUsedAt: null,
      },
      secret: "sk_live_created_once",
    };
    vi.spyOn(globalThis, "fetch")
      .mockImplementationOnce(() => response({ data: created }, true, 201))
      .mockImplementationOnce(() =>
        response({ data: [key, created.key], pageInfo }),
      );
    render(
      <ToastProvider>
        <KeysConsole initialKeys={[key]} />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Create key" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(
      within(dialog).getByLabelText("Key name"),
      "Release verification",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Create key" }),
    );
    expect(await screen.findByText("sk_live_created_once")).toBeVisible();
    expect(
      screen.getByText(
        "This is the only time the full secret is shown. Store it before closing.",
      ),
    ).toBeVisible();
    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      1,
      "/api/keys",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("renders the exact repeat-rotation conflict without removing the credential", async () => {
    const rotated = { ...key, rotatedAt: "2026-08-20T11:20:00.000Z" };
    vi.spyOn(globalThis, "fetch").mockImplementationOnce(() =>
      response(
        {
          error: {
            code: "KEY_ALREADY_ROTATED",
            message:
              "This key has already been rotated. Create a new key if another secret is required.",
            requestId: "req-ui",
          },
        },
        false,
        409,
      ),
    );
    render(
      <ToastProvider>
        <KeysConsole initialKeys={[rotated]} />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Rotate" }));
    expect(
      await screen.findByText(
        "This key has already been rotated. Create a new key if another secret is required.",
      ),
    ).toBeVisible();
    expect(screen.getByText("Production read path")).toBeVisible();
  });

  it("switches a thirty-day chart to a never-used key and retains endpoint evidence", async () => {
    const unused: ApiKey = {
      ...key,
      id: "78a000000000000000000005",
      name: "Audit export trial",
      lastUsedAt: null,
    };
    const usage: UsageRecord[] = Array.from({ length: 30 }, (_, index) => ({
      id: `usage-${index}`,
      keyId: key.id,
      date: new Date(Date.UTC(2026, 7, 5 + index)).toISOString().slice(0, 10),
      endpoint: "/api/demo/profile",
      method: "GET",
      requestCount: index + 1,
    }));
    render(<UsageDashboard keys={[key, unused]} usage={usage} />);
    expect(
      screen.getByRole("img", { name: /465 requests across thirty days/ }),
    ).toBeVisible();
    expect(screen.getByText("GET /api/demo/profile")).toBeVisible();
    await userEvent.selectOptions(
      screen.getByLabelText("Credential"),
      unused.id,
    );
    expect(
      screen.getByText(
        "This key has not sent a request in the selected period.",
      ),
    ).toBeVisible();
  });

  it("derives operation summaries and response examples from the supplied contract", () => {
    const contract = {
      openapi: "3.1.0",
      info: {
        title: "Contract title",
        version: "1.0.0",
        description: "Contract description",
      },
      paths: {
        "/api/demo/profile": {
          get: {
            summary: "Contract-owned summary",
            responses: {
              "200": {
                description: "Contract-owned response",
                content: {
                  "application/json": { example: { data: { plan: "Scale" } } },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: { Profile: { properties: { plan: { type: "string" } } } },
        securitySchemes: { ApiKeyBearer: { type: "http", scheme: "bearer" } },
      },
    };
    render(<ApiDocs contract={contract} />);
    expect(screen.getByText("Contract-owned summary")).toBeVisible();
    expect(screen.getByText(/Contract-owned response/)).toBeVisible();
    expect(screen.getByText("Profile")).toBeVisible();
  });
});
