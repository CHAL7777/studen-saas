import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-xl border text-sm font-semibold tracking-[-0.015em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 outline-none before:pointer-events-none before:absolute before:inset-x-5 before:top-0 before:h-px before:bg-white/25 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[4px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          "border-primary/25 bg-primary text-primary-foreground shadow-[0_18px_40px_-18px] shadow-primary/45 hover:-translate-y-0.5 hover:bg-primary/92 hover:shadow-[0_24px_50px_-18px] hover:shadow-primary/50",
        destructive:
          "border-destructive/30 bg-destructive text-white shadow-[0_18px_40px_-18px] shadow-destructive/35 hover:-translate-y-0.5 hover:bg-destructive/92 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "border-border/75 bg-card/72 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_30px_-24px_rgba(15,23,42,0.8)] backdrop-blur-md hover:-translate-y-0.5 hover:border-primary/25 hover:bg-accent/45 hover:text-accent-foreground dark:bg-input/25 dark:border-input dark:hover:bg-input/50",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground shadow-[0_12px_26px_-22px_rgba(15,23,42,0.65)] hover:-translate-y-0.5 hover:bg-secondary/88",
        ghost:
          "border-transparent bg-transparent shadow-none hover:bg-accent/55 hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2 has-[>svg]:px-3.5",
        sm: "h-8 rounded-lg gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-11 px-6 has-[>svg]:px-4.5",
        icon: "size-10 rounded-2xl",
        "icon-sm": "size-8 rounded-xl",
        "icon-lg": "size-11 rounded-2xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
