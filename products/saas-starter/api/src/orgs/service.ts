import { randomBytes } from "node:crypto";

import type { createAuthService } from "../auth/service.js";
import { AppError } from "../errors/app-error.js";
import type { OrgRepository } from "./repository.js";
import type { OrganizationRole } from "./schema.js";

type AuthService = ReturnType<typeof createAuthService>;

export function createOrgService(
  repository: OrgRepository,
  auth: AuthService,
  provisionOrganization: (organizationId: string) => Promise<void> = async () =>
    undefined,
) {
  return {
    list: (userId: string) => repository.listForUser(userId),
    async create(userId: string, name: string) {
      const id = randomId();
      const slug = `${slugify(name)}-${id.slice(-4)}`;
      const organization = {
        id,
        name,
        slug,
        createdAt: new Date().toISOString(),
      };
      const membership = { organizationId: id, userId, role: "owner" as const };
      await repository.create(organization, membership);
      await provisionOrganization(id);
      await auth.repository.updateUser(userId, { activeOrganizationId: id });
      return { organization, membership };
    },
    async switchOrganization(userId: string, organizationId: string) {
      if (!(await repository.getMembership(organizationId, userId))) {
        throw new AppError(
          404,
          "ORGANIZATION_NOT_FOUND",
          "Organization not found for this account.",
        );
      }
      await auth.repository.updateUser(userId, {
        activeOrganizationId: organizationId,
      });
      return { activeOrganizationId: organizationId };
    },
    async invite(
      userId: string,
      organizationId: string,
      email: string,
      role: Exclude<OrganizationRole, "owner">,
    ) {
      const membership = await repository.getMembership(organizationId, userId);
      if (
        !membership ||
        (membership.role !== "owner" && membership.role !== "admin")
      ) {
        throw new AppError(
          403,
          "ROLE_REQUIRED",
          "An owner or admin role is required.",
        );
      }
      const invitation = {
        id: randomId(),
        organizationId,
        email,
        role,
        status: "pending" as const,
        createdAt: new Date().toISOString(),
      };
      await repository.createInvitation(invitation);
      return invitation;
    },
    repository,
  };
}

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "workspace"
  );
}

function randomId() {
  return randomBytes(12).toString("hex");
}
