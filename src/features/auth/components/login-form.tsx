"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { initialAuthState } from "../state";
import { signInAction } from "../actions";
import { PasswordField } from "./password-field";

/** Sign-in form backed by the `signInAction` Server Action. Redirects to `next` on success. */
export function LoginForm({ next, notice }: { next: string; notice?: string | null }) {
  const [state, formAction, pending] = useActionState(signInAction, initialAuthState);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const error = state.status === "error" ? state.message : null;

  return (
    <form action={formAction} className="space-y-5" noValidate data-testid="login-form">
      <input type="hidden" name="next" value={next} />

      {notice && !error && (
        <div
          role="status"
          data-testid="auth-notice"
          className="rounded-xl bg-cyan/10 px-3.5 py-3 text-sm leading-6 text-ink-2"
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          data-testid="auth-error"
          className="flex items-start gap-2.5 rounded-xl bg-danger/10 px-3.5 py-3 text-sm leading-6 text-danger"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="login-email">E-mail address</Label>
        <input
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          aria-invalid={state.status === "error" && state.field === "email" ? true : undefined}
          disabled={pending}
          data-testid="login-email"
          className="field-input"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="login-password">Password</Label>
        </div>
        <PasswordField
          id="login-password"
          name="password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          placeholder="Your password"
          invalid={state.status === "error" && state.field === "password"}
          disabled={pending}
          testId="login-password"
        />
      </div>

      <Button type="submit" disabled={pending} className="w-full" data-testid="login-submit">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Signing in…
          </>
        ) : (
          <>
            Sign in <ArrowRight className="size-4" aria-hidden="true" />
          </>
        )}
      </Button>

      <p className="text-center text-sm text-muted">
        New to Najm?{" "}
        <Link
          href={`/register?next=${encodeURIComponent(next)}`}
          className="font-medium text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
        >
          Create a free account
        </Link>
      </p>
    </form>
  );
}
