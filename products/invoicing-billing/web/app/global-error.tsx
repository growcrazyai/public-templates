"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-canvas text-foreground grid min-h-dvh place-items-center p-6">
        <main className="max-w-md text-center">
          <p className="text-destructive text-xs font-bold tracking-widest uppercase">
            Application error
          </p>
          <h1 className="mt-3 text-3xl font-semibold">
            Ledgerline needs another try
          </h1>
          <p className="text-muted-foreground mt-3">
            Your client, invoice, and payment records are unchanged.
          </p>
          <Button className="mt-6" onClick={reset}>
            Try again
          </Button>
        </main>
      </body>
    </html>
  );
}
