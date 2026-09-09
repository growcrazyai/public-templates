import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="grid min-h-96 place-items-center text-center">
      <div className="max-w-md">
        <p className="text-accent-strong text-xs font-bold tracking-widest uppercase">
          Not found
        </p>
        <h1 className="mt-3 text-3xl font-semibold">
          That console page is unavailable
        </h1>
        <p className="text-muted-foreground mt-3 leading-7">
          The address may have changed, or the credential is no longer listed.
        </p>
        <Button asChild className="mt-6">
          <Link href="/overview">Return to overview</Link>
        </Button>
      </div>
    </section>
  );
}
