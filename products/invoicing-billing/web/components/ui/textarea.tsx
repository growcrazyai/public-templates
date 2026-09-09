import * as React from "react";

import { cn } from "@/lib/cn";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "border-border bg-canvas text-foreground placeholder:text-muted-foreground focus-visible:border-focus focus-visible:ring-focus/25 min-h-36 w-full resize-y rounded-lg border px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-55",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
