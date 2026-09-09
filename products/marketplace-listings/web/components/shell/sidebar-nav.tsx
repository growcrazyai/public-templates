"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

import { NavItem } from "./nav-item";

export const primaryNavigation = [
  { href: "/overview", label: "Overview", icon: "dashboard" },
  { href: "/listings", label: "Browse", icon: "search" },
  { href: "/sell", label: "Sell", icon: "store" },
  { href: "/sell/listings", label: "Your listings", icon: "listings" },
  { href: "/sell/enquiries", label: "Enquiries", icon: "enquiries" },
  { href: "/settings/general", label: "Settings", icon: "settings" },
] as const;

export function SidebarNav() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside className={cn("sticky top-0 hidden h-dvh shrink-0 border-r border-border bg-sidebar p-3 transition-[width] md:flex md:w-64 md:flex-col", collapsed && "md:w-20")}>
      <div className={cn("flex min-h-14 items-center gap-3 px-2", collapsed && "justify-center px-0")}>
        <span aria-hidden className="grid size-9 place-items-center rounded-lg bg-accent text-sm font-bold text-accent-foreground">S</span>
        <span className={cn("font-semibold tracking-tight", collapsed && "sr-only")}>Second Shelf</span>
      </div>
      <nav aria-label="Primary" className="mt-5 grid gap-1">
        {primaryNavigation.map((item) => <NavItem collapsed={collapsed} key={item.href} {...item} />)}
      </nav>
      <Button aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="mt-auto" onClick={() => setCollapsed((value) => !value)} size={collapsed ? "icon" : "default"} variant="ghost">
        <Icon className="size-5" name={collapsed ? "panelOpen" : "panelClose"} />
        {!collapsed ? "Collapse" : null}
      </Button>
    </aside>
  );
}
