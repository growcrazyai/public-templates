"use client";

import { Dialog } from "radix-ui";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

import { NavItem } from "./nav-item";
import { primaryNavigation } from "./sidebar-nav";

export function MobileNavSheet() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root onOpenChange={setOpen} open={open}>
      <Dialog.Trigger asChild>
        <Button
          aria-label="Open navigation"
          className="md:hidden"
          size="icon"
          variant="ghost"
        >
          <Icon className="size-5" name="menu" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-overlay data-[state=open]:animate-overlay-in fixed inset-0 z-40" />
        <Dialog.Content className="border-border bg-sidebar shadow-dialog data-[state=open]:animate-sheet-in fixed inset-y-0 left-0 z-50 w-[min(20rem,calc(100vw-3rem))] border-r p-4">
          <div className="flex min-h-12 items-center justify-between">
            <Dialog.Title className="font-semibold">
              Northstar Workspace
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button aria-label="Close navigation" size="icon" variant="ghost">
                <Icon className="size-5" name="x" />
              </Button>
            </Dialog.Close>
          </div>
          <nav aria-label="Mobile primary" className="mt-6 grid gap-1">
            {primaryNavigation.map((item) => (
              <NavItem
                key={item.href}
                onNavigate={() => setOpen(false)}
                {...item}
              />
            ))}
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
