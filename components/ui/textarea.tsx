import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border-input placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground flex min-h-[108px] w-full rounded-2xl border bg-card/60 px-3.5 py-3 text-base shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_30px_-22px_rgba(15,23,42,0.85)] backdrop-blur-sm transition-[color,box-shadow,border-color,background-color] outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/24",
        "focus-visible:border-ring focus-visible:bg-background/72 focus-visible:ring-ring/50 focus-visible:ring-[4px]",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
