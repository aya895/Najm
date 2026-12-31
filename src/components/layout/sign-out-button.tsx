"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { signOutAction } from "@/features/auth/actions";
import { cn } from "@/lib/class-names";

/** Signs the user out on the server and returns to the landing page. */
export function SignOutButton({ className, label = "Sign out" }: { className?: string; label?: string }) {
  const [pending, setPending] = React.useState(false);
  return (
    <form
      action={async () => {
        setPending(true);
        try {
          await signOutAction();
        } finally {
          setPending(false);
        }
      }}
    >
      <button
        type="submit"
        disabled={pending}
        data-testid="sign-out-button"
        className={cn(
          "inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-ink-2 transition-colors hover:bg-white/[0.06] hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan disabled:opacity-60",
          className,
        )}
      >
        <LogOut className="size-4" aria-hidden="true" />
        {pending ? "Signing out…" : label}
      </button>
    </form>
  );
}
