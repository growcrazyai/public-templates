"use client";

import Link from "next/link";
import { Dialog } from "radix-ui";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";

const destinations: Array<{
  href: string;
  label: string;
  detail: string;
  icon: IconName;
}> = [
  {
    href: "/overview",
    label: "Overview",
    detail: "Workspace health and recent notes",
    icon: "dashboard",
  },
  {
    href: "/organizations",
    label: "Organizations",
    detail: "Memberships, roles, and invitations",
    icon: "building",
  },
  {
    href: "/examples/notes",
    label: "Notes",
    detail: "Shared workspace notes",
    icon: "notes",
  },
  {
    href: "/pricing",
    label: "Pricing",
    detail: "Compare Free, Team, and Scale",
    icon: "billing",
  },
  {
    href: "/settings/billing",
    label: "Billing",
    detail: "Subscription, usage, and invoices",
    icon: "billing",
  },
  {
    href: "/account/profile",
    label: "Profile",
    detail: "Account name and email",
    icon: "user",
  },
  {
    href: "/account/security",
    label: "Security",
    detail: "Password and active sessions",
    icon: "user",
  },
  {
    href: "/settings/general",
    label: "General settings",
    detail: "Workspace preferences",
    icon: "settings",
  },
  {
    href: "/settings/appearance",
    label: "Appearance",
    detail: "Light, dark, and system themes",
    icon: "palette",
  },
];

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    function openMenu(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    }
    window.addEventListener("keydown", openMenu);
    return () => window.removeEventListener("keydown", openMenu);
  }, []);
  const matches = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return normalized
      ? destinations.filter((item) =>
          `${item.label} ${item.detail}`.toLowerCase().includes(normalized),
        )
      : destinations;
  }, [query]);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <Dialog.Trigger asChild>
        <Button aria-label="Open command menu" size="icon" variant="ghost">
          <Icon className="size-5" name="search" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-overlay data-[state=open]:animate-overlay-in fixed inset-0 z-40" />
        <Dialog.Content className="border-border bg-surface shadow-dialog data-[state=open]:animate-dialog-in fixed top-24 left-1/2 z-50 w-[min(38rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-xl border focus:outline-none">
          <Dialog.Title className="sr-only">Go to a page</Dialog.Title>
          <Dialog.Description className="sr-only">
            Search all product destinations.
          </Dialog.Description>
          <div className="border-border border-b p-3">
            <Input
              autoFocus
              aria-label="Search destinations"
              placeholder="Search pages…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <nav
            aria-label="Command destinations"
            className="max-h-[55vh] overflow-y-auto p-2"
          >
            {matches.length ? (
              matches.map((item) => (
                <Dialog.Close asChild key={item.href}>
                  <Link
                    className="hover:bg-surface-raised focus-visible:ring-focus flex min-h-14 items-center gap-3 rounded-lg px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                    href={item.href}
                  >
                    <Icon
                      className="text-muted-foreground size-5"
                      name={item.icon}
                    />
                    <span>
                      <span className="block font-semibold">{item.label}</span>
                      <span className="text-muted-foreground block text-xs">
                        {item.detail}
                      </span>
                    </span>
                  </Link>
                </Dialog.Close>
              ))
            ) : (
              <p className="text-muted-foreground p-6 text-center text-sm">
                No matching destination.
              </p>
            )}
          </nav>
          <p className="border-border text-muted-foreground border-t px-4 py-3 text-xs">
            Press Esc to close · Ctrl/⌘ K to toggle
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
