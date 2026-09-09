import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppShell } from "@/components/shell/app-shell";
import "@/styles/globals.css";

import { sans } from "./fonts";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "Practice Field", template: "%s | Practice Field" },
  description: "A complete course publishing and learning workflow exemplar.",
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
