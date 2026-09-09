import { Breadcrumbs } from "./breadcrumbs";
import { MobileNavSheet } from "./mobile-nav-sheet";
import { ThemeMenu } from "./theme-menu";

export function TopBar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-canvas/90 px-4 backdrop-blur md:px-8">
      <MobileNavSheet />
      <Breadcrumbs />
      <div className="ml-auto"><ThemeMenu /></div>
    </header>
  );
}
