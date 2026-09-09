"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export function ErrorState({
  title = "Console data could not be loaded",
  retry,
}: {
  title?: string;
  retry?: () => void;
}) {
  return (
    <section className="border-destructive/30 bg-destructive/5 grid min-h-72 place-items-center rounded-xl border p-8 text-center">
      <div className="max-w-sm">
        <Icon name="alert" className="text-destructive mx-auto size-7" />
        <h2 className="mt-4 text-lg font-semibold">{title}</h2>
        <p className="text-muted-foreground mt-2 text-sm leading-6">
          The current page is still available. Retry when the connection is
          ready.
        </p>
        {retry ? (
          <Button className="mt-5" onClick={retry} variant="secondary">
            Try again
          </Button>
        ) : null}
      </div>
    </section>
  );
}
