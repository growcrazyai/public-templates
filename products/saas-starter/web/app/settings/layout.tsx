import type { ReactNode } from "react";

import { PageHeader } from "@/components/shell/page-header";
import { NavItem } from "@/components/shell/nav-item";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Manage workspace preferences, appearance, and billing."
      />
      <div className="grid gap-7 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Settings" className="flex gap-2 lg:flex-col">
          <NavItem href="/settings/general" icon="settings" label="General" />
          <NavItem
            href="/settings/appearance"
            icon="palette"
            label="Appearance"
          />
          <NavItem href="/settings/billing" icon="billing" label="Billing" />
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
