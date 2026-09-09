"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export function ErrorState({ title = "Notes could not be loaded", retry }: { title?: string; retry?: () => void }) {
  return (
    <section className="grid min-h-72 place-items-center rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">
      <div className="max-w-sm">
        <Icon name="alert" className="mx-auto size-7 text-destructive" />
        <h2 className="mt-4 text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">The current page is still available. Retry when the connection is ready.</p>
        {retry ? <Button className="mt-5" onClick={retry} variant="secondary">Try again</Button> : null}
      </div>
    </section>
  );
}
