import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppShell } from "@/components/shell/app-shell";
import "@/styles/globals.css";

import { sans } from "./fonts";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: {
    default: "Northstar Workspace",
    template: "%s | Northstar Workspace",
  },
  description:
    "A complete SaaS workspace with organizations, roles, and billing.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html className={sans.className} lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
