import { hashPassword, hashToken } from "../auth/service.js";
import type { AuthFixture } from "../auth/repository.js";
import type { BillingFixture } from "../billing/repository.js";
import type { OrganizationFixture } from "../orgs/repository.js";

const password = "correct-horse-battery-staple";

export const authFixture: AuthFixture = {
  users: [
    {
      id: "65c000000000000000000001",
      name: "Mira Chen",
      email: "owner@example.test",
      state: "verified",
      activeOrganizationId: "65b000000000000000000001",
      createdAt: "2026-06-10T09:00:00.000Z",
      passwordDigest: hashPassword(
        password,
        "10000000000000000000000000000001",
      ),
    },
    {
      id: "65c000000000000000000002",
      name: "Jon Bell",
      email: "admin@example.test",
      state: "unverified",
      activeOrganizationId: "65b000000000000000000001",
      createdAt: "2026-07-14T10:00:00.000Z",
      passwordDigest: hashPassword(
        password,
        "10000000000000000000000000000002",
      ),
    },
    {
      id: "65c000000000000000000003",
      name: "Samira Iqbal",
      email: "member@example.test",
      state: "disabled",
      activeOrganizationId: "65b000000000000000000001",
      createdAt: "2026-07-20T11:00:00.000Z",
      passwordDigest: hashPassword(
        password,
        "10000000000000000000000000000003",
      ),
    },
    {
      id: "65c000000000000000000004",
      name: "Theo Grant",
      email: "viewer@example.test",
      state: "verified",
      activeOrganizationId: "65b000000000000000000001",
      createdAt: "2026-08-02T12:00:00.000Z",
      passwordDigest: hashPassword(
        password,
        "10000000000000000000000000000004",
      ),
    },
  ],
  sessions: [
    {
      id: "65d000000000000000000001",
      userId: "65c000000000000000000001",
      tokenHash: hashToken("expired-session-token"),
      createdAt: "2020-01-01T00:00:00.000Z",
      expiresAt: "2020-01-02T00:00:00.000Z",
    },
  ],
  resetTokens: [
    {
      tokenHash: hashToken("valid-reset-token"),
      userId: "65c000000000000000000001",
      expiresAt: "2099-01-01T00:00:00.000Z",
    },
    {
      tokenHash: hashToken("expired-reset-token"),
      userId: "65c000000000000000000001",
      expiresAt: "2020-01-01T00:00:00.000Z",
    },
  ],
  verificationTokens: [
    {
      tokenHash: hashToken("valid-verification-token"),
      userId: "65c000000000000000000002",
      expiresAt: "2099-01-01T00:00:00.000Z",
    },
    {
      tokenHash: hashToken("expired-verification-token"),
      userId: "65c000000000000000000002",
      expiresAt: "2020-01-01T00:00:00.000Z",
    },
  ],
};

export const organizationFixture: OrganizationFixture = {
  organizations: [
    {
      id: "65b000000000000000000001",
      name: "Northstar Studio",
      slug: "northstar-studio",
      createdAt: "2026-06-10T09:00:00.000Z",
    },
    {
      id: "65b000000000000000000002",
      name: "Field Office",
      slug: "field-office",
      createdAt: "2026-08-18T09:00:00.000Z",
    },
  ],
  memberships: [
    {
      organizationId: "65b000000000000000000001",
      userId: "65c000000000000000000001",
      role: "owner",
    },
    {
      organizationId: "65b000000000000000000002",
      userId: "65c000000000000000000001",
      role: "owner",
    },
    {
      organizationId: "65b000000000000000000001",
      userId: "65c000000000000000000002",
      role: "admin",
    },
    {
      organizationId: "65b000000000000000000001",
      userId: "65c000000000000000000003",
      role: "member",
    },
    {
      organizationId: "65b000000000000000000001",
      userId: "65c000000000000000000004",
      role: "viewer",
    },
  ],
  invitations: [],
};

export const billingFixture: BillingFixture = {
  subscriptions: [
    {
      organizationId: "65b000000000000000000001",
      planId: "team",
      status: "active",
      interval: "monthly",
      renewsAt: "2026-09-30T00:00:00.000Z",
      usage: { seats: 4, seatLimit: 10 },
      lastEventAt: "2026-09-01T10:00:00.000Z",
    },
    {
      organizationId: "65b000000000000000000002",
      planId: "scale",
      status: "past_due",
      interval: "yearly",
      renewsAt: null,
      usage: { seats: 3, seatLimit: 50 },
      lastEventAt: "2026-09-02T10:00:00.000Z",
    },
  ],
  invoices: [
    {
      id: "65e000000000000000000001",
      organizationId: "65b000000000000000000001",
      issuedAt: "2026-08-01T00:00:00.000Z",
      amount: 1800,
      currency: "USD",
      status: "paid",
    },
    {
      id: "65e000000000000000000002",
      organizationId: "65b000000000000000000001",
      issuedAt: "2026-09-01T00:00:00.000Z",
      amount: 1800,
      currency: "USD",
      status: "paid",
    },
  ],
  events: [],
};
