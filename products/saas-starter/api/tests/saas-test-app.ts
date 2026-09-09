import { createApp } from "../src/app.js";
import type { AuthDeliveryAdapter } from "../src/auth/email-templates.js";
import { createMemoryAuthRepository } from "../src/auth/repository.js";
import { createMemoryBillingRepository } from "../src/billing/repository.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { createMemoryOrgRepository } from "../src/orgs/repository.js";
import {
  authFixture,
  billingFixture,
  organizationFixture,
} from "../src/seed/saas-fixture.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

export function createSaasTestApp(authDelivery?: AuthDeliveryAdapter) {
  return createApp({
    notes: createMemoryNoteRepository(notesFixture),
    auth: createMemoryAuthRepository(authFixture),
    ...(authDelivery ? { authDelivery } : {}),
    orgs: createMemoryOrgRepository(organizationFixture),
    billing: createMemoryBillingRepository(billingFixture),
  });
}
