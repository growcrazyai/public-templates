"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="grid min-h-dvh place-items-center bg-canvas p-6 text-foreground">
        <main className="max-w-md text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-destructive">Application error</p>
          <h1 className="mt-3 text-3xl font-semibold">Practice Field needs another try</h1>
          <p className="mt-3 text-muted-foreground">Your enrollment and lesson progress are unchanged.</p>
          <Button className="mt-6" onClick={reset}>Try again</Button>
        </main>
      </body>
    </html>
  );
}
