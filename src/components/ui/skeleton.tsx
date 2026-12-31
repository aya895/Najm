import { cn } from "@/lib/class-names";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-xl bg-white/[0.06]", className)} {...props} />;
}
