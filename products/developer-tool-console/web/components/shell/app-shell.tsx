import type { ReactNode } from "react";

import { SidebarNav } from "./sidebar-nav";
import { TopBar } from "./top-bar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="bg-canvas text-foreground min-h-dvh md:flex">
      <SidebarNav />
      <div className="min-w-0 flex-1">
        <TopBar />
        <main
          className="mx-auto w-full max-w-screen-2xl px-4 py-8 md:px-8 md:py-10"
          id="main-content"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
