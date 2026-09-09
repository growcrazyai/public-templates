import { Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";
import { TopFilterBar } from "./top-filter-bar";

export function DataAppShell() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className={`app-shell${collapsed ? " is-sidebar-collapsed" : ""}`}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
      <div className="workspace">
        <TopFilterBar />
        <main id="main-content">
          <Outlet />
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
