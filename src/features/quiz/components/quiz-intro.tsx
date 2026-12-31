"use client";

import { Info, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FIRST_PASS_ACK_LABEL } from "@/lib/gamification/rules";

/** "Before you start" panel shown before question 1; Q1 is only fetched after acknowledgement. */
export function QuizIntro({
  objectName,
  notice,
  loading,
  error,
  onAcknowledge,
  onClose,
}: {
  objectName: string;
  /** Server-supplied rules notice (falls back to the shared constant). */
  notice: string;
  loading: boolean;
  error: string | null;
  onAcknowledge: () => void;
  onClose: () => void;
}) {
  return (
    <div className="space-y-5" data-testid="quiz-intro">
      <div className="rounded-2xl bg-starlight/[0.06] p-4 sm:p-5">
        <p className="flex items-center gap-2 font-display text-sm font-semibold text-starlight">
          <Info className="size-4 shrink-0" aria-hidden="true" />
          Before you start
        </p>
        <p className="mt-2.5 text-sm leading-6 text-ink" data-testid="quiz-first-pass-notice">
          {notice}
        </p>
      </div>

      <ul className="grid gap-2 text-sm text-ink-2 sm:grid-cols-3">
        {[
          ["5 questions", "One at a time, with explanations"],
          ["4/5 to pass", "Score 4 or 5 correct answers"],
          ["+100 XP", "Once, on your first successful pass"],
        ].map(([title, hint]) => (
          <li key={title} className="rounded-xl bg-abyss/50 px-3.5 py-3">
            <span className="block font-mono text-xs font-medium tabular-nums text-cyan">{title}</span>
            <span className="mt-1 block text-xs leading-5 text-muted">{hint}</span>
          </li>
        ))}
      </ul>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-danger/10 px-3.5 py-3 text-sm leading-6 text-danger"
          data-testid="quiz-error"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Not now
        </Button>
        <Button onClick={onAcknowledge} disabled={loading} data-testid="quiz-ack-button" className="sm:min-w-64">
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading your questions…
            </>
          ) : (
            FIRST_PASS_ACK_LABEL
          )}
        </Button>
      </div>
      <p className="text-center text-xs text-muted sm:text-right">
        Challenge: <span className="text-ink-2">{objectName}</span>
      </p>
    </div>
  );
}
