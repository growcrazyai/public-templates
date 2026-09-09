import type { Db } from "mongodb";

import type { Invitation, Membership, Organization } from "./schema.js";

export type OrganizationFixture = {
  organizations: Organization[];
  memberships: Membership[];
  invitations: Invitation[];
};

export interface OrgRepository {
  listForUser(
    userId: string,
  ): Promise<{ organization: Organization; membership: Membership }[]>;
  get(id: string): Promise<Organization | null>;
  getMembership(
    organizationId: string,
    userId: string,
  ): Promise<Membership | null>;
  create(organization: Organization, membership: Membership): Promise<void>;
  createInvitation(invitation: Invitation): Promise<void>;
}

export function createMemoryOrgRepository(
  initial: OrganizationFixture,
): OrgRepository {
  const state = structuredClone(initial);
  return {
    async listForUser(userId) {
      return state.memberships
        .filter((membership) => membership.userId === userId)
        .map((membership) => ({
          membership: structuredClone(membership),
          organization: structuredClone(
            state.organizations.find(
              (org) => org.id === membership.organizationId,
            )!,
          ),
        }));
    },
    async get(id) {
      return structuredClone(
        state.organizations.find((org) => org.id === id) ?? null,
      );
    },
    async getMembership(organizationId, userId) {
      return structuredClone(
        state.memberships.find(
          (membership) =>
            membership.organizationId === organizationId &&
            membership.userId === userId,
        ) ?? null,
      );
    },
    async create(organization, membership) {
      state.organizations.push(structuredClone(organization));
      state.memberships.push(structuredClone(membership));
    },
    async createInvitation(invitation) {
      state.invitations.push(structuredClone(invitation));
    },
  };
}

export function createMongoOrgRepository(database: Db): OrgRepository {
  const organizations = database.collection<Organization>("organizations");
  const memberships = database.collection<Membership>("memberships");
  const invitations = database.collection<Invitation>("invitations");
  return {
    async listForUser(userId) {
      const userMemberships = (
        await memberships.find({ userId }).toArray()
      ).map(stripMongoId);
      const result = [];
      for (const membership of userMemberships) {
        const organization = await organizations.findOne({
          id: membership.organizationId,
        });
        if (organization)
          result.push({ membership, organization: stripMongoId(organization) });
      }
      return result;
    },
    async get(id) {
      const organization = await organizations.findOne({ id });
      return organization ? stripMongoId(organization) : null;
    },
    async getMembership(organizationId, userId) {
      const membership = await memberships.findOne({ organizationId, userId });
      return membership ? stripMongoId(membership) : null;
    },
    async create(organization, membership) {
      await organizations.insertOne(
        organization as Organization & { _id?: never },
      );
      await memberships.insertOne(membership as Membership & { _id?: never });
    },
    async createInvitation(invitation) {
      await invitations.insertOne(invitation as Invitation & { _id?: never });
    },
  };
}

function stripMongoId<T>({
  _id: _ignored,
  ...value
}: T & { _id?: unknown }): T {
  return value as T;
}
