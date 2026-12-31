import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/class-names";

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-sans text-sm font-medium transition-[background-color,color,transform] duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan disabled:pointer-events-none disabled:opacity-50 disabled:hover:scale-100 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-void hover:bg-primary-hover active:bg-primary-active active:text-white",
        explore: "btn-explore-gradient",
        secondary: "bg-[#0D2839] text-ink hover:bg-[#123a4f]",
        ghost: "text-ink-2 hover:bg-white/[0.07] hover:text-ink",
        outline: "bg-white/[0.05] text-ink hover:bg-white/[0.1]",
        destructive: "bg-danger text-void hover:bg-danger/90 active:bg-danger/80",
        link: "h-auto rounded-sm px-0 text-cyan underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 rounded-md px-3 text-[13px]",
        md: "h-11 px-4",
        lg: "h-12 px-5 text-[15px]",
        icon: "h-11 w-11",
        "icon-sm": "h-9 w-9 rounded-md",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild = false, ...props },
  ref,
) {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});

export { buttonVariants };
