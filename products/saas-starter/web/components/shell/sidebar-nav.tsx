"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

import { NavItem } from "./nav-item";

export const primaryNavigation = [
  { href: "/overview", label: "Overview", icon: "dashboard" },
  { href: "/organizations", label: "Organizations", icon: "building" },
  { href: "/examples/notes", label: "Notes", icon: "notes" },
  { href: "/settings/billing", label: "Billing", icon: "billing" },
  { href: "/settings/general", label: "Settings", icon: "settings" },
] as const;

export function SidebarNav() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside
      className={cn(
        "border-border bg-sidebar sticky top-0 hidden h-dvh shrink-0 border-r p-3 transition-[width] md:flex md:w-64 md:flex-col",
        collapsed && "md:w-20",
      )}
    >
      <div
        className={cn(
          "flex min-h-14 items-center gap-3 px-2",
          collapsed && "justify-center px-0",
        )}
      >
        <span
          aria-hidden
          className="bg-accent text-accent-foreground grid size-9 place-items-center rounded-lg text-sm font-bold"
        >
          N
        </span>
        <span
          className={cn("font-semibold tracking-tight", collapsed && "sr-only")}
        >
          Northstar Workspace
        </span>
      </div>
      <nav aria-label="Primary" className="mt-5 grid gap-1">
        {primaryNavigation.map((item) => (
          <NavItem collapsed={collapsed} key={item.href} {...item} />
        ))}
      </nav>
      <Button
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="mt-auto"
        onClick={() => setCollapsed((value) => !value)}
        size={collapsed ? "icon" : "default"}
        variant="ghost"
      >
        <Icon
          className="size-5"
          name={collapsed ? "panelOpen" : "panelClose"}
        />
        {!collapsed ? "Collapse" : null}
      </Button>
    </aside>
  );
}
