"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icon } from "@/components/ui/icon";

const labels: Record<string, string> = {
  overview: "Overview",
  examples: "Examples",
  notes: "Notes",
  new: "New note",
  edit: "Edit",
  settings: "Settings",
  general: "General",
  appearance: "Appearance",
  billing: "Billing",
  organizations: "Organizations",
  pricing: "Pricing",
  account: "Account",
  profile: "Profile",
  security: "Security",
  "sign-in": "Sign in",
  "sign-up": "Sign up",
  "forgot-password": "Forgot password",
  "reset-password": "Reset password",
  "verify-email": "Verify email",
  checkout: "Checkout",
  success: "Complete",
  cancel: "Canceled",
  dev: "Development",
  states: "States",
};

export function Breadcrumbs() {
  const segments = (usePathname() ?? "/").split("/").filter(Boolean);
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="text-muted-foreground flex min-w-0 items-center gap-1 text-sm">
        {segments.map((segment, index) => {
          const href =
            segment === "settings"
              ? "/settings/general"
              : segment === "examples"
                ? "/examples/notes"
                : segment === "dev"
                  ? "/dev/states"
                  : `/${segments.slice(0, index + 1).join("/")}`;
          const final = index === segments.length - 1;
          const label =
            labels[segment] ?? (segment.length === 24 ? "Note" : segment);
          return (
            <li className="flex min-w-0 items-center gap-1" key={href}>
              {index > 0 ? (
                <Icon className="size-3.5 shrink-0" name="chevron" />
              ) : null}
              {final ? (
                <span aria-current="page" className="text-foreground truncate">
                  {label}
                </span>
              ) : (
                <Link className="hover:text-foreground truncate" href={href}>
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
