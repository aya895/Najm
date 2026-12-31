"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Loader2, MailCheck, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { initialAuthState } from "../state";
import { signUpAction } from "../actions";
import { PasswordField } from "./password-field";

/**
 * Create-account form. Defaults `next` to /onboarding so new users finish the 3-step setup.
 * If the auth provider requires e-mail confirmation, shows a"check your e-mail" panel instead.
 */
export function RegisterForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signUpAction, initialAuthState);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [displayName, setDisplayName] = React.useState("");
  const error = state.status === "error" ? state.message : null;

  if (state.status === "check-email") {
    return (
      <div className="rounded-2xl bg-cyan/[0.07] p-5 text-center" role="status" data-testid="auth-check-email">
        <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-void/60 text-cyan">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-3 font-display text-lg font-semibold text-ink">Check your e-mail</h2>
        <p className="mt-1.5 text-sm leading-6 text-ink-2">{state.message}</p>
        <Button asChild variant="secondary" className="mt-5 w-full">
          <Link href={`/login?next=${encodeURIComponent(next)}`}>Go to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate data-testid="register-form">
      <input type="hidden" name="next" value={next} />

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
        <Label htmlFor="register-name">
          Display name <span className="font-normal text-muted">(optional)</span>
        </Label>
        <input
          id="register-name"
          name="displayName"
          type="text"
          autoComplete="nickname"
          maxLength={60}
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          placeholder="What should we call you?"
          aria-invalid={state.status === "error" && state.field === "displayName" ? true : undefined}
          disabled={pending}
          data-testid="register-name"
          className="field-input"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="register-email">E-mail address</Label>
        <input
          id="register-email"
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
          data-testid="register-email"
          className="field-input"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="register-password">Password</Label>
        <PasswordField
          id="register-password"
          name="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          minLength={8}
          invalid={state.status === "error" && state.field === "password"}
          describedBy="register-password-hint"
          disabled={pending}
          testId="register-password"
        />
        <p id="register-password-hint" className="text-xs leading-5 text-muted">
          At least 8 characters. Your progress, favorites and saved events live in your private observatory.
        </p>
      </div>

      <Button type="submit" disabled={pending} className="w-full" data-testid="register-submit">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Creating your account…
          </>
        ) : (
          <>
            Create free account <ArrowRight className="size-4" aria-hidden="true" />
          </>
        )}
      </Button>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href={`/login?next=${encodeURIComponent(next)}`}
          className="font-medium text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
        >
          Sign in
        </Link>
      </p>
      <p className="text-center text-xs leading-5 text-muted">
        Browsing the sky, catalog and events stays free without an account. You can create one whenever you want to save
        progress.
      </p>
    </form>
  );
}
