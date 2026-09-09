import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppShell } from "@/components/shell/app-shell";
import "@/styles/globals.css";

import { sans } from "./fonts";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "Northstar Notes", template: "%s | Northstar Notes" },
  description: "A complete notes workflow exemplar.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html className={sans.className} lang="en" suppressHydrationWarning>
      {/* suppressHydrationWarning on html and body absorbs attributes injected
          before React loads (browser extensions, OS scroll tuning); it never
          masks content mismatches, which React still surfaces. */}
      <body suppressHydrationWarning>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Providers><AppShell>{children}</AppShell></Providers>
      </body>
    </html>
  );
}
