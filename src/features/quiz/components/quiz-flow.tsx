"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RotateCcw, Telescope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { quizRulesNotice, type QuizAnswerInput, type QuizPayload, type QuizSubmitResult } from "@/lib/backend/types";
import { cn } from "@/lib/class-names";
import { startQuizAction, submitQuizAction } from "../actions";
import { QuizIntro } from "./quiz-intro";
import { QuizQuestionCard } from "./quiz-question";
import { QuizResultScreen } from "./quiz-result";

type Phase = "intro" | "loading" | "question" | "submitting" | "result" | "error";

export type QuizFlowProps = {
  objectId: string;
  objectName: string;
  signedIn: boolean;
  status: "available" | "unlocked";
  /** Where to return after signing in (defaults to this object's catalog page). */
  nextPath?: string;
  triggerClassName?: string;
  triggerVariant?: "primary" | "secondary";
  triggerLabel?: string;
};

/**
 * Challenge flow:
 * 1. Intro with the "Before you start" first-pass notice — question 1 is never requested or
 *    rendered until the visitor clicks "I understand — Start quiz".
 * 2. One question per screen (5), graded only by the server action on submit.
 * 3. Result: score ring, XP or practice-only message, level-up panel with newly available
 *    objects, new badges and per-question explanations.
 * Guests see a friendly sign-in prompt instead of the quiz.
 */
export function QuizFlow({
  objectId,
  objectName,
  signedIn,
  status,
  nextPath,
  triggerClassName,
  triggerVariant,
  triggerLabel,
}: QuizFlowProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [guestOpen, setGuestOpen] = React.useState(false);
  const [phase, setPhase] = React.useState<Phase>("intro");
  const [quiz, setQuiz] = React.useState<QuizPayload | null>(null);
  const [current, setCurrent] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, number>>({});
  const [result, setResult] = React.useState<QuizSubmitResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const signInTarget = nextPath ?? `/catalog/${objectId}`;
  const defaultLabel = status === "unlocked" ? "Review quiz" : "Take challenge";
  const resolvedTriggerLabel = triggerLabel ?? defaultLabel;
  const notice = quizRulesNotice();

  const resetFlow = React.useCallback(() => {
    setPhase("intro");
    setQuiz(null);
    setCurrent(0);
    setAnswers({});
    setResult(null);
    setError(null);
  }, []);

  const handleTrigger = React.useCallback(() => {
    if (!signedIn) {
      setGuestOpen(true);
      return;
    }
    resetFlow();
    setOpen(true);
  }, [resetFlow, signedIn]);

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      setOpen(next);
      if (!next) resetFlow();
    },
    [resetFlow],
  );

  const acknowledgeAndStart = React.useCallback(async () => {
    setPhase("loading");
    setError(null);
    const response = await startQuizAction(objectId);
    if (!response.ok) {
      setError(response.message);
      setPhase("error");
      return;
    }
    setQuiz(response.quiz);
    setCurrent(0);
    setAnswers({});
    setResult(null);
    setPhase("question");
  }, [objectId]);

  const submitAnswers = React.useCallback(async () => {
    if (!quiz) return;
    const payload: QuizAnswerInput[] = [];
    for (const question of quiz.questions) {
      const selected = answers[question.id];
      if (selected == null) return;
      payload.push({ questionId: question.id, selectedIndex: selected });
    }
    setPhase("submitting");
    setError(null);
    const response = await submitQuizAction(objectId, payload);
    if (!response.ok) {
      setError(response.message);
      setPhase("question");
      return;
    }
    setResult(response.result);
    setPhase("result");
    // Server Components (catalog, detail sidebar, observatory) re-render with the new unlock.
    router.refresh();
  }, [answers, objectId, quiz, router]);

  const question = quiz?.questions[current] ?? null;
  const total = quiz?.questions.length ?? 5;

  return (
    <>
      <Button
        variant={triggerVariant ?? (status === "unlocked" ? "secondary" : "primary")}
        onClick={handleTrigger}
        data-testid="quiz-open-button"
        className={cn("w-full", triggerClassName)}
        aria-label={`${resolvedTriggerLabel}: ${objectName}`}
      >
        {status === "unlocked" ? (
          <RotateCcw className="size-4" aria-hidden="true" />
        ) : (
          <Telescope className="size-4" aria-hidden="true" />
        )}
        {resolvedTriggerLabel}
      </Button>

      {/* Guest prompt: progress requires an account. */}
      <Dialog open={guestOpen} onOpenChange={setGuestOpen}>
        <DialogContent className="max-w-md" data-testid="quiz-guest-dialog">
          <DialogHeader>
            <DialogTitle>Sign in to take this challenge</DialogTitle>
            <DialogDescription>
              Quizzes, XP and unlocks are saved to your Najm account. Create a free account or sign in — you will come
              straight back to {objectName}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Button asChild>
              <Link href={`/register?next=${encodeURIComponent(signInTarget)}`}>Create free account</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href={`/login?next=${encodeURIComponent(signInTarget)}`}>Sign in</Link>
            </Button>
          </div>
          <p className="text-center text-xs text-muted">
            Browsing the catalog and events stays free without an account.
          </p>
        </DialogContent>
      </Dialog>

      {/* Main challenge dialog */}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-2xl" data-testid="quiz-dialog">
          <DialogHeader>
            <DialogTitle>
              {phase === "intro" || phase === "loading" || phase === "error"
                ? "Before you start"
                : phase === "result"
                  ? "Your result"
                  : `Question ${current + 1} of ${total}`}
            </DialogTitle>
            <DialogDescription>
              {phase === "result"
                ? "Explanations for every answer are below."
                : phase === "question" || phase === "submitting"
                  ? "Choose the best answer, then continue."
                  : "Read the first-pass rule below. Question 1 appears only after you acknowledge it."}
            </DialogDescription>
          </DialogHeader>

          {phase === "intro" && (
            <QuizIntro
              objectName={objectName}
              notice={notice}
              loading={false}
              error={null}
              onAcknowledge={acknowledgeAndStart}
              onClose={() => handleOpenChange(false)}
            />
          )}

          {phase === "loading" && (
            <div className="flex flex-col items-center gap-3 py-10 text-center" role="status" aria-live="polite">
              <span
                className="size-8 animate-spin rounded-full border-2 border-cyan/30 border-t-cyan"
                aria-hidden="true"
              />
              <p className="text-sm text-ink-2">Preparing your five questions…</p>
            </div>
          )}

          {phase === "error" && (
            <QuizIntro
              objectName={objectName}
              notice={notice}
              loading={false}
              error={error ?? "The challenge could not be loaded right now. Please try again."}
              onAcknowledge={acknowledgeAndStart}
              onClose={() => handleOpenChange(false)}
            />
          )}

          {(phase === "question" || phase === "submitting") && question && (
            <QuizQuestionCard
              question={question}
              questionNumber={current + 1}
              total={total}
              selectedIndex={answers[question.id]}
              submitting={phase === "submitting"}
              error={error}
              onSelect={(originalIndex) => setAnswers((prev) => ({ ...prev, [question.id]: originalIndex }))}
              onBack={() => {
                setError(null);
                setCurrent((value) => Math.max(0, value - 1));
              }}
              onNext={() => {
                if (current >= total - 1) {
                  void submitAnswers();
                } else {
                  setError(null);
                  setCurrent((value) => Math.min(total - 1, value + 1));
                }
              }}
            />
          )}

          {phase === "result" && result && (
            <QuizResultScreen
              objectId={objectId}
              objectName={objectName}
              result={result}
              onRetry={resetFlow}
              onClose={() => handleOpenChange(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
