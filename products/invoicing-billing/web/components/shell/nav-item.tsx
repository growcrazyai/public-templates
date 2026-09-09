"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icon, type IconName } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export function NavItem({
  href,
  icon,
  label,
  collapsed = false,
  onNavigate,
}: {
  href: string;
  icon: IconName;
  label: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active =
    pathname === href ||
    (href !== "/overview" && pathname.startsWith(`${href}/`));
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={cn(
        "group text-muted-foreground hover:bg-surface-raised hover:text-foreground focus-visible:ring-focus flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none",
        active && "bg-accent-soft text-accent-strong",
        collapsed && "justify-center px-0",
      )}
      href={href}
      onClick={() => onNavigate?.()}
      title={collapsed ? label : undefined}
    >
      <Icon className="size-5 shrink-0" name={icon} />
      <span className={cn(collapsed && "sr-only")}>{label}</span>
    </Link>
  );
}
