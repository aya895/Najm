"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/class-names";

/**
 * Password input with a show/hide toggle. Fully controlled; forwards standard input props.
 * The toggle has an accessible name and a 44px touch target.
 */
export function PasswordField({
  id,
  name,
  value,
  onChange,
  autoComplete,
  minLength,
  placeholder = "At least 8 characters",
  invalid = false,
  describedBy,
  disabled,
  testId,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  minLength?: number;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
  testId?: string;
}) {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className="relative">
      {/* unslop-anything-ignore placeholder-label: paired with persistent <Label htmlFor={id}> in parent form */}
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        minLength={minLength}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        required
        data-testid={testId}
        className="field-input pr-14"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className={cn(
          "absolute right-1.5 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white/[0.06] hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan",
        )}
      >
        {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
      </button>
    </div>
  );
}
