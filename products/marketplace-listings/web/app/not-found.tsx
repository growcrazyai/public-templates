import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="grid min-h-96 place-items-center text-center">
      <div className="max-w-md">
        <p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Not found</p>
        <h1 className="mt-3 text-3xl font-semibold">That marketplace record is unavailable</h1>
        <p className="mt-3 leading-7 text-muted-foreground">The address may have changed, or the seller may have removed the listing.</p>
        <Button asChild className="mt-6"><Link href="/listings">Return to listings</Link></Button>
      </div>
    </section>
  );
}
