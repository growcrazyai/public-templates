import { Breadcrumbs } from "./breadcrumbs";
import { CommandMenu } from "./command-menu";
import { MobileNavSheet } from "./mobile-nav-sheet";
import { ThemeMenu } from "./theme-menu";
import { SessionMenu } from "@/features/auth/session";

export function TopBar() {
  return (
    <header className="border-border bg-canvas/90 sticky top-0 z-30 flex h-16 items-center gap-3 border-b px-4 backdrop-blur md:px-8">
      <MobileNavSheet />
      <Breadcrumbs />
      <div className="ml-auto flex items-center gap-2">
        <CommandMenu />
        <SessionMenu />
        <ThemeMenu />
      </div>
    </header>
  );
}
