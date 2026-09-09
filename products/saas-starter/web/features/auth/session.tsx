"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  api,
  ApiClientError,
  type OrganizationMembership,
  type PublicSession,
  type User,
} from "@/lib/api/client";

type SessionContextValue = {
  status: "loading" | "guest" | "authenticated";
  user: User | null;
  session: PublicSession | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] =
    useState<SessionContextValue["status"]>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<PublicSession | null>(null);

  const refresh = useCallback(async () => {
    try {
      const result = await api.getSession();
      setUser(result.data.user);
      setSession(result.data.session);
      setStatus("authenticated");
    } catch (caught) {
      if (caught instanceof ApiClientError && caught.status === 401) {
        setUser(null);
        setSession(null);
        setStatus("guest");
        return;
      }
      setStatus("guest");
      throw caught;
    }
  }, []);

  useEffect(() => {
    void refresh().catch(() => undefined);
  }, [refresh]);

  const signOut = useCallback(async () => {
    await api.signOut();
    setUser(null);
    setSession(null);
    setStatus("guest");
  }, []);

  const value = useMemo(
    () => ({ status, user, session, refresh, signOut }),
    [refresh, session, signOut, status, user],
  );
  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context)
    throw new Error("useSession must be used within SessionProvider");
  return context;
}

export function GuardedRoute({ children }: { children: ReactNode }) {
  const session = useSession();
  if (session.status === "loading") return <PageSkeleton />;
  if (session.status === "guest") {
    return (
      <div className="space-y-4">
        <ErrorState title="Sign in to open this workspace" />
        <Button asChild>
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </div>
    );
  }
  return children;
}

type Role = OrganizationMembership["membership"]["role"];
const roleRank: Record<Role, number> = {
  owner: 4,
  admin: 3,
  member: 2,
  viewer: 1,
};

export function RequireRole({
  role,
  atLeast,
  children,
}: {
  role: Role;
  atLeast: Role;
  children: ReactNode;
}) {
  if (roleRank[role] < roleRank[atLeast]) {
    return (
      <section className="border-border bg-surface rounded-xl border p-5">
        <p className="font-semibold">Permission required</p>
        <p className="text-muted-foreground mt-2 text-sm leading-6">
          This action is available to {atLeast}s and workspace owners. Your
          current role is {role}.
        </p>
      </section>
    );
  }
  return children;
}

export function SignOutDialog({ trigger }: { trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const { signOut } = useSession();
  const router = useRouter();
  const toast = useToast();

  async function confirm() {
    setPending(true);
    try {
      await signOut();
      setOpen(false);
      toast({
        title: "Signed out",
        description: "This browser session has ended.",
      });
      router.push("/sign-in");
      router.refresh();
    } catch (caught) {
      toast({
        title: "Could not sign out",
        description: caught instanceof Error ? caught.message : "Try again.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <ConfirmDialog
      trigger={trigger ?? <Button variant="secondary">Sign out</Button>}
      open={open}
      onOpenChange={setOpen}
      title="Sign out of this session?"
      description="Other signed-in browsers will remain active."
      confirmLabel="Sign out"
      pendingLabel="Signing out"
      pending={pending}
      onConfirm={() => void confirm()}
    />
  );
}

export function SessionMenu() {
  const session = useSession();
  if (session.status === "loading")
    return (
      <span
        aria-label="Loading account"
        className="bg-surface-raised block h-9 w-24 animate-pulse rounded-lg"
      />
    );
  if (session.status === "guest") {
    return (
      <div className="flex items-center gap-1">
        <Button asChild size="compact" variant="ghost">
          <Link href="/sign-in">Sign in</Link>
        </Button>
        <Button asChild size="compact">
          <Link href="/sign-up">Start free</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <Button asChild size="compact" variant="ghost">
        <Link href="/account/profile">{session.user?.name}</Link>
      </Button>
      <SignOutDialog
        trigger={
          <Button size="compact" variant="secondary">
            Sign out
          </Button>
        }
      />
    </div>
  );
}
