"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { PageHeader } from "@/components/shell/page-header";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { GuardedRoute, RequireRole, useSession } from "@/features/auth/session";
import { api, type OrganizationMembership } from "@/lib/api/client";

type InviteRole = "admin" | "member" | "viewer";

export function OrganizationsView() {
  return (
    <GuardedRoute>
      <OrganizationsContent />
    </GuardedRoute>
  );
}

function OrganizationsContent() {
  const session = useSession();
  const toast = useToast();
  const queryClient = useQueryClient();
  const organizations = useQuery({
    queryKey: ["organizations"],
    queryFn: () => api.listOrganizations(),
  });
  const [newName, setNewName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<InviteRole>("member");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    await queryClient.invalidateQueries({ queryKey: ["organizations"] });
  }

  async function createOrganization(event: React.FormEvent) {
    event.preventDefault();
    setPending("create");
    setError(null);
    try {
      const result = await api.createOrganization(newName);
      setNewName("");
      await reload();
      await api.switchOrganization(result.data.organization.id);
      await session.refresh();
      toast({
        title: "Workspace created",
        description: `${result.data.organization.name} is now active.`,
      });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not create workspace.",
      );
    } finally {
      setPending(null);
    }
  }

  async function switchOrganization(item: OrganizationMembership) {
    setPending(item.organization.id);
    setError(null);
    try {
      await api.switchOrganization(item.organization.id);
      await session.refresh();
      toast({
        title: "Workspace switched",
        description: item.organization.name,
      });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not switch workspace.",
      );
    } finally {
      setPending(null);
    }
  }

  const active = organizations.data?.data.find(
    (item) => item.organization.id === session.user?.activeOrganizationId,
  );
  async function invite(event: React.FormEvent) {
    event.preventDefault();
    if (!active) return;
    setPending("invite");
    setError(null);
    try {
      await api.inviteMember(active.organization.id, inviteEmail, inviteRole);
      setInviteEmail("");
      toast({
        title: "Invitation created",
        description: `${inviteEmail} can now join ${active.organization.name}.`,
      });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not create invitation.",
      );
    } finally {
      setPending(null);
    }
  }

  if (organizations.isPending) return <PageSkeleton />;
  if (organizations.isError)
    return (
      <ErrorState
        title="Workspaces could not be loaded"
        retry={() => void organizations.refetch()}
      />
    );
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Collaboration"
        title="Organizations"
        description="Create, switch, and invite members without leaving your account."
      />
      {error ? (
        <p
          role="alert"
          className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-3 text-sm"
        >
          {error}
        </p>
      ) : null}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(19rem,0.6fr)]">
        <section className="border-border bg-surface rounded-xl border p-5 md:p-7">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-accent-strong text-xs font-bold tracking-widest uppercase">
                Your workspaces
              </p>
              <h2 className="mt-2 text-xl font-semibold">Memberships</h2>
            </div>
            <span className="text-muted-foreground text-sm">
              {organizations.data.data.length} total
            </span>
          </div>
          <ul className="divide-border mt-5 divide-y">
            {organizations.data.data.map((item) => {
              const current =
                item.organization.id === session.user?.activeOrganizationId;
              return (
                <li
                  className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
                  key={item.organization.id}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{item.organization.name}</p>
                      {current ? (
                        <span className="bg-success/10 text-success rounded-full px-2 py-1 text-xs font-semibold">
                          Active
                        </span>
                      ) : null}
                    </div>
                    <p className="text-muted-foreground mt-1 text-sm capitalize">
                      {item.membership.role} · /{item.organization.slug}
                    </p>
                  </div>
                  <Button
                    disabled={current || pending === item.organization.id}
                    onClick={() => void switchOrganization(item)}
                    size="compact"
                    variant="secondary"
                  >
                    {pending === item.organization.id
                      ? "Switching"
                      : current
                        ? "Current"
                        : "Switch"}
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
        <div className="space-y-6">
          <form
            className="border-border bg-surface space-y-4 rounded-xl border p-5"
            onSubmit={createOrganization}
          >
            <div>
              <h2 className="font-semibold">Create a workspace</h2>
              <p className="text-muted-foreground mt-1 text-sm leading-6">
                You become the owner automatically.
              </p>
            </div>
            <div className="field-stack">
              <label htmlFor="organization-name">Name</label>
              <Input
                id="organization-name"
                minLength={2}
                maxLength={80}
                required
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
              />
            </div>
            <Button disabled={pending === "create"}>
              {pending === "create" ? "Creating" : "Create workspace"}
            </Button>
          </form>
          {active ? (
            <RequireRole role={active.membership.role} atLeast="admin">
              <form
                className="border-border bg-surface space-y-4 rounded-xl border p-5"
                onSubmit={invite}
              >
                <div>
                  <h2 className="font-semibold">
                    Invite to {active.organization.name}
                  </h2>
                  <p className="text-muted-foreground mt-1 text-sm leading-6">
                    Choose the least access this person needs.
                  </p>
                </div>
                <div className="field-stack">
                  <label htmlFor="invite-email">Email</label>
                  <Input
                    id="invite-email"
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(event) => setInviteEmail(event.target.value)}
                  />
                </div>
                <div className="field-stack">
                  <label htmlFor="invite-role">Role</label>
                  <select
                    className="control"
                    id="invite-role"
                    value={inviteRole}
                    onChange={(event) =>
                      setInviteRole(event.target.value as InviteRole)
                    }
                  >
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <Button disabled={pending === "invite"}>
                  {pending === "invite"
                    ? "Creating invitation"
                    : "Create invitation"}
                </Button>
              </form>
            </RequireRole>
          ) : null}
        </div>
      </div>
    </div>
  );
}
