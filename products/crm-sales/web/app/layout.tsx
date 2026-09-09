import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppShell } from "@/components/shell/app-shell";
import "@/styles/globals.css";

import { sans } from "./fonts";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "Folio CRM", template: "%s | Folio CRM" },
  description: "A complete relationship and sales pipeline workflow.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html className={sans.className} lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Providers><AppShell>{children}</AppShell></Providers>
      </body>
    </html>
  );
}
