import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/class-names";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 font-sans text-xs font-medium leading-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-white/[0.06] text-ink-2",
        accent: "bg-iris/20 text-ink",
        cyan: "bg-cyan/15 text-ink",
        success: "bg-success/10 text-success",
        warning: "bg-warning/10 text-warning",
        danger: "bg-danger/10 text-danger",
        starlight: "bg-starlight/10 text-starlight",
        outline: "bg-white/[0.04] text-ink-2",
      },
      size: {
        sm: "px-2 py-0 text-[11px] leading-5",
        md: "px-2.5 py-0.5 text-xs",
      },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}

export { badgeVariants };
