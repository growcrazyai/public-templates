"use client";

import { Dialog } from "radix-ui";
import { useState } from "react";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  api,
  ApiClientError,
  type ApiKey,
  type CreateApiKeyInput,
} from "@/lib/api/client";

const allScopes: CreateApiKeyInput["scopes"] = [
  "profile:read",
  "events:read",
  "projects:read",
  "usage:read",
];

export function KeysConsole({ initialKeys }: { initialKeys: ApiKey[] }) {
  const [keys, setKeys] = useState(initialKeys);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<CreateApiKeyInput["scopes"]>([
    "profile:read",
  ]);
  const [pending, setPending] = useState<string | null>(null);
  const [reveal, setReveal] = useState<{
    secret: string;
    title: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revoke, setRevoke] = useState<ApiKey | null>(null);
  const toast = useToast();

  const refresh = async () => setKeys((await api.listKeys()).data);
  const message = (value: unknown) =>
    value instanceof ApiClientError
      ? value.message
      : "The key request could not be completed.";

  async function createKey() {
    setError(null);
    setPending("create");
    try {
      const result = (await api.createKey({ name, scopes })).data;
      await refresh();
      setReveal({
        secret: result.secret,
        title: `${result.key.name} is ready`,
      });
      setCreateOpen(false);
      setName("");
      setScopes(["profile:read"]);
      toast({
        title: "API key created",
        description: "Copy the secret before dismissing the one-time reveal.",
      });
    } catch (value) {
      setError(message(value));
    } finally {
      setPending(null);
    }
  }

  async function rotateKey(key: ApiKey) {
    setError(null);
    setPending(`rotate-${key.id}`);
    try {
      const result = (await api.rotateKey(key.id)).data;
      await refresh();
      setReveal({
        secret: result.secret,
        title: `${result.key.name} was rotated`,
      });
      toast({
        title: "Key rotated",
        description: "The previous secret stopped working immediately.",
      });
    } catch (value) {
      setError(message(value));
    } finally {
      setPending(null);
    }
  }

  async function revokeKey() {
    if (!revoke) return;
    setError(null);
    setPending(`revoke-${revoke.id}`);
    try {
      await api.revokeKey(revoke.id);
      await refresh();
      toast({
        title: "Key revoked",
        description: `${revoke.name} can no longer authenticate calls.`,
      });
      setRevoke(null);
    } catch (value) {
      setError(message(value));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Credentials"
        title="API keys"
        description="Issue narrowly scoped credentials, see when they were last used, and retire access without exposing stored secrets."
        actions={
          <Button
            onClick={() => {
              setError(null);
              setCreateOpen(true);
            }}
          >
            <Icon className="size-4" name="plus" />
            Create key
          </Button>
        }
      />
      {reveal ? (
        <section
          aria-live="polite"
          className="border-accent bg-accent-soft rounded-xl border p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-semibold">{reveal.title}</p>
              <p className="text-muted-foreground mt-1 text-sm">
                This is the only time the full secret is shown. Store it before
                closing.
              </p>
            </div>
            <Button onClick={() => setReveal(null)} variant="ghost">
              I stored it
            </Button>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <code className="border-border bg-surface min-w-0 flex-1 overflow-x-auto rounded-lg border px-4 py-3 font-mono text-sm">
              {reveal.secret}
            </code>
            <Button
              onClick={async () => {
                await navigator.clipboard?.writeText(reveal.secret);
                toast({ title: "Secret copied" });
              }}
              variant="secondary"
            >
              <Icon className="size-4" name="copy" />
              Copy
            </Button>
          </div>
        </section>
      ) : null}
      {error ? (
        <div
          className="border-destructive bg-surface flex items-start gap-3 rounded-xl border p-4"
          role="alert"
        >
          <Icon
            className="text-destructive mt-0.5 size-5 shrink-0"
            name="alert"
          />
          <div>
            <p className="font-semibold">Key action needs attention</p>
            <p className="text-muted-foreground mt-1 text-sm">{error}</p>
          </div>
        </div>
      ) : null}
      <section
        className="border-border bg-surface overflow-x-auto rounded-xl border"
        aria-label="Issued API keys"
      >
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-border text-muted-foreground border-b text-xs tracking-wider uppercase">
            <tr>
              <th className="px-5 py-4">Key</th>
              <th className="px-5 py-4">Scopes</th>
              <th className="px-5 py-4">Last used</th>
              <th className="px-5 py-4">State</th>
              <th className="px-5 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {keys.map((key) => (
              <tr key={key.id}>
                <td className="px-5 py-4">
                  <p className="font-semibold">{key.name}</p>
                  <code className="text-muted-foreground mt-1 block text-xs">
                    {key.prefix}••••••••
                  </code>
                </td>
                <td className="px-5 py-4">
                  <div className="flex max-w-xs flex-wrap gap-1.5">
                    {key.scopes.map((scope) => (
                      <span
                        className="bg-surface-raised rounded-full px-2 py-1 font-mono text-xs"
                        key={scope}
                      >
                        {scope}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="text-muted-foreground px-5 py-4">
                  {key.lastUsedAt ? formatDate(key.lastUsedAt) : "Never"}
                </td>
                <td className="px-5 py-4">
                  <span
                    className={
                      key.status === "active"
                        ? "text-success"
                        : "text-destructive"
                    }
                  >
                    ●{" "}
                    {key.status === "active"
                      ? key.rotatedAt
                        ? "Active · rotated"
                        : "Active"
                      : "Revoked"}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-2">
                    <Button
                      disabled={key.status === "revoked" || pending !== null}
                      onClick={() => void rotateKey(key)}
                      size="compact"
                      variant="secondary"
                    >
                      <Icon
                        className={
                          pending === `rotate-${key.id}`
                            ? "size-4 animate-spin"
                            : "size-4"
                        }
                        name="rotate"
                      />
                      Rotate
                    </Button>
                    <Button
                      disabled={key.status === "revoked" || pending !== null}
                      onClick={() => setRevoke(key)}
                      size="compact"
                      variant="ghost"
                    >
                      Revoke
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <Dialog.Root open={createOpen} onOpenChange={setCreateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="bg-overlay data-[state=open]:animate-overlay-in fixed inset-0 z-40" />
          <Dialog.Content className="border-border bg-surface shadow-dialog fixed top-1/2 left-1/2 z-50 w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6">
            <Dialog.Title className="text-xl font-semibold">
              Create API key
            </Dialog.Title>
            <Dialog.Description className="text-muted-foreground mt-2 text-sm leading-6">
              Name the caller and grant only the operations it needs.
            </Dialog.Description>
            <label className="mt-5 grid gap-2 text-sm font-semibold">
              Key name
              <Input
                autoFocus
                onChange={(event) => setName(event.target.value)}
                placeholder="Release verification"
                value={name}
              />
            </label>
            <fieldset className="mt-5">
              <legend className="text-sm font-semibold">Scopes</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {allScopes.map((scope) => (
                  <label
                    className="border-border flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm"
                    key={scope}
                  >
                    <input
                      checked={scopes.includes(scope)}
                      onChange={(event) =>
                        setScopes((current) =>
                          event.target.checked
                            ? [...current, scope]
                            : current.filter((item) => item !== scope),
                        )
                      }
                      type="checkbox"
                    />
                    <code>{scope}</code>
                  </label>
                ))}
              </div>
            </fieldset>
            {error ? (
              <p className="text-destructive mt-4 text-sm" role="alert">
                {error}
              </p>
            ) : null}
            <div className="mt-6 flex justify-end gap-3">
              <Dialog.Close asChild>
                <Button variant="secondary">Cancel</Button>
              </Dialog.Close>
              <Button
                disabled={
                  pending === "create" ||
                  name.trim().length < 3 ||
                  scopes.length === 0
                }
                onClick={() => void createKey()}
              >
                {pending === "create" ? "Creating key" : "Create key"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <ConfirmDialog
        confirmLabel="Revoke key"
        description={
          revoke
            ? `${revoke.name} will stop authenticating immediately. Existing usage history remains available.`
            : ""
        }
        onConfirm={() => void revokeKey()}
        onOpenChange={(open) => {
          if (!open) setRevoke(null);
        }}
        open={Boolean(revoke)}
        pending={Boolean(revoke && pending === `revoke-${revoke.id}`)}
        pendingLabel="Revoking key"
        title="Revoke this key?"
      />
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
    new Date(value),
  );
}
