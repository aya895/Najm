"use client";

import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/class-names";
import type { QuizQuestionPublic } from "@/lib/backend/types";

/**
 * One question per screen with a real fieldset/legend and native radio inputs.
 * `selectedIndex` is the ORIGINAL option index (what the server grades), while the radio values
 * are the displayed positions — `originalIndexes` maps one to the other.
 */
export function QuizQuestionCard({
  question,
  questionNumber,
  total,
  selectedIndex,
  submitting,
  error,
  onSelect,
  onBack,
  onNext,
}: {
  question: QuizQuestionPublic;
  /** 1-based position for display. */
  questionNumber: number;
  total: number;
  selectedIndex: number | undefined;
  submitting: boolean;
  error: string | null;
  onSelect: (originalIndex: number) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const isFirst = questionNumber <= 1;
  const isLast = questionNumber >= total;
  const answered = selectedIndex != null;

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (answered && !submitting) onNext();
      }}
      data-testid="quiz-question"
      data-question-number={questionNumber}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2" aria-hidden="true">
          {Array.from({ length: total }).map((_, index) => {
            const step = index + 1;
            return (
              <span
                key={step}
                className={cn(
                  "block h-1.5 rounded-full transition-colors",
                  step === questionNumber
                    ? "w-7 bg-cyan"
                    : step < questionNumber
                      ? "w-4 bg-iris/70"
                      : "w-4 bg-white/10",
                )}
              />
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs tabular-nums text-muted">
            Question {questionNumber} of {total}
          </span>
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium capitalize text-ink-2">
            {question.difficulty}
          </span>
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="font-display text-xl font-semibold leading-8 text-ink sm:text-2xl sm:leading-9">
          {question.prompt}
        </legend>
        <div className="grid gap-2.5">
          {question.options.map((option, displayIndex) => {
            const originalIndex = question.originalIndexes[displayIndex] ?? displayIndex;
            const checked = selectedIndex === originalIndex;
            return (
              <label
                key={`${question.id}-${displayIndex}`}
                data-testid={`quiz-option-${displayIndex}`}
                data-checked={checked ? "true" : "false"}
                className={cn(
                  "flex min-h-12 cursor-pointer items-start gap-3 rounded-xl p-3.5 text-left text-sm leading-6 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cyan sm:p-4",
                  checked ? "bg-cyan/[0.12] text-ink" : "bg-abyss/50 text-ink-2 hover:bg-white/[0.06]",
                )}
              >
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={originalIndex}
                  checked={checked}
                  onChange={() => onSelect(originalIndex)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full transition-colors",
                    checked ? "bg-cyan text-void" : "bg-void/60",
                  )}
                >
                  {checked && <CheckCircle2 className="size-3.5" strokeWidth={3} />}
                </span>
                <span>{option}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {error && (
        <div role="alert" className="rounded-xl bg-danger/10 px-3.5 py-3 text-sm leading-6 text-danger">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-1">
        <Button type="button" variant="ghost" onClick={onBack} disabled={isFirst || submitting}>
          <ArrowLeft className="size-4" aria-hidden="true" /> Back
        </Button>
        <Button type="submit" disabled={!answered || submitting} data-testid="quiz-next-button" className="min-w-32">
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Scoring…
            </>
          ) : isLast ? (
            "Submit answers"
          ) : (
            <>
              Next <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
