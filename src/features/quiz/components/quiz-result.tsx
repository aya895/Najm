"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Award, CheckCircle2, CircleX, RotateCcw, Trophy, XCircle } from "lucide-react";
import { ScoreRing } from "@/components/data/score-ring";
import { useSound } from "@/components/fx/sound-provider";
import { Button } from "@/components/ui/button";
import { BADGE_BY_CODE } from "@/lib/gamification/badges";
import type { QuizSubmitResult } from "@/lib/backend/types";

/** XP / practice-only line for a completed attempt, matching the disclosed first-pass rule. */
export function xpMessage(
  result: Pick<QuizSubmitResult, "firstPass" | "xpAwarded" | "practiceOnly" | "passed">,
): string {
  if (result.firstPass) return `+${result.xpAwarded} XP earned — first pass!`;
  if (result.practiceOnly) return "Practice only — no additional XP";
  if (!result.passed) return "No XP yet — pass with 4/5 or better to earn +100 XP";
  return "No additional XP — this object was already unlocked";
}

/**
 * Result screen: score ring, pass/fail copy, XP earned or practice-only message, level-up panel
 * listing the two newly available objects, new badges and per-question explanations.
 */
export function QuizResultScreen({
  objectId,
  objectName,
  result,
  onRetry,
  onClose,
}: {
  objectId: string;
  objectName: string;
  result: QuizSubmitResult;
  onRetry: () => void;
  onClose: () => void;
}) {
  const { playQuizComplete, playBadgeEarned } = useSound();
  const playedRef = React.useRef(false);

  React.useEffect(() => {
    if (playedRef.current) return;
    playedRef.current = true;
    playQuizComplete(result.passed);
    if (result.newBadges.length > 0) {
      const timer = window.setTimeout(() => playBadgeEarned(), 420);
      return () => window.clearTimeout(timer);
    }
  }, [playBadgeEarned, playQuizComplete, result.newBadges.length, result.passed]);

  const heading = result.passed
    ? result.firstPass
      ? `${objectName} unlocked!`
      : "Practice run passed"
    : "Not passed yet";
  const subcopy = result.passed
    ? result.firstPass
      ? `You scored ${result.score}/${result.outOf}. ${objectName} is now yours — keep exploring to unlock more.`
      : `You scored ${result.score}/${result.outOf}. This object was already unlocked, so this retake was practice only.`
    : `You scored ${result.score}/${result.outOf}. You need 4/5 or better to pass — review the explanations and try again.`;

  return (
    <div className="space-y-5" data-testid="quiz-result" data-passed={result.passed ? "true" : "false"}>
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:text-left">
        <ScoreRing score={result.score} outOf={result.outOf} passed={result.passed} label="Quiz score" size={116} />
        <div className="min-w-0 space-y-1.5" role="status" aria-live="polite">
          <h2 className="font-display text-2xl font-semibold text-ink">{heading}</h2>
          <p className="text-sm leading-6 text-ink-2">{subcopy}</p>
          <p
            className={
              result.firstPass
                ? "inline-flex items-center gap-1.5 rounded-full bg-starlight/10 px-3 py-1 text-xs font-semibold text-starlight"
                : "inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] px-3 py-1 text-xs font-medium text-ink-2"
            }
            data-testid="quiz-xp"
          >
            <Trophy className="size-3.5" aria-hidden="true" />
            {xpMessage(result)}
            <span className="font-mono text-[11px] text-muted">· {result.totalXp} XP total</span>
          </p>
        </div>
      </div>

      {result.leveledUp && (
        <section
          aria-labelledby="quiz-levelup-heading"
          className="rounded-xl bg-surface p-4 sm:p-5"
          data-testid="quiz-levelup"
        >
          <h3 id="quiz-levelup-heading" className="mt-1 font-display text-lg font-semibold text-ink">
            Level {result.previousLevel} → Level {result.level}
          </h3>
          {result.newlyAvailable.length > 0 ? (
            <>
              <p className="mt-1 text-sm leading-6 text-ink-2">
                {result.newlyAvailable.length === 2
                  ? "Two new objects are"
                  : `${result.newlyAvailable.length} new object(s) are`}{" "}
                now available in your catalog:
              </p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2" data-testid="quiz-newly-available">
                {result.newlyAvailable.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/catalog/${item.id}`}
                      onClick={onClose}
                      className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-void/50 px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-void/70 focus-visible:outline-2 focus-visible:outline-cyan"
                    >
                      <span className="truncate">{item.name}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-cyan">
                        Explore <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-1 text-sm leading-6 text-ink-2">
              Every catalog object is already available. New discoveries will appear here first.
            </p>
          )}
        </section>
      )}

      {result.newBadges.length > 0 && (
        <section aria-label="New badges" className="rounded-xl bg-starlight/[0.05] p-4" data-testid="quiz-new-badges">
          <p className="text-xs font-semibold text-starlight">New badges earned</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {result.newBadges.map((code) => {
              const badge = BADGE_BY_CODE[code];
              return (
                <li key={code} className="flex items-start gap-2.5 text-sm">
                  <Award className="mt-1 size-4 shrink-0 text-starlight" aria-hidden="true" />
                  <span>
                    <span className="font-semibold text-ink">{badge.name}</span>
                    <span className="block text-xs leading-5 text-ink-2">{badge.description}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="quiz-review-heading" className="space-y-2.5">
        <h3 id="quiz-review-heading" className="font-display text-base font-semibold text-ink">
          Review your answers
        </h3>
        <ol className="space-y-2.5">
          {result.answers.map((answer, index) => (
            <li
              key={answer.questionId}
              className="rounded-2xl bg-abyss/50 p-4"
              data-testid="quiz-review-item"
              data-correct={answer.correct ? "true" : "false"}
            >
              <div className="flex items-start gap-2.5">
                {answer.correct ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-muted">
                    Question {index + 1} · {answer.correct ? "Correct" : "Incorrect"}
                  </p>
                  <p className="mt-1 text-sm font-medium leading-6 text-ink">{answer.prompt}</p>
                </div>
              </div>
              <ul className="mt-3 grid gap-1.5">
                {answer.options.map((option, optionIndex) => {
                  const isCorrect = optionIndex === answer.correctIndex;
                  const isSelected = optionIndex === answer.selectedIndex;
                  return (
                    <li
                      key={`${answer.questionId}-${optionIndex}`}
                      className={
                        isCorrect
                          ? "flex items-start gap-2 rounded-lg bg-success/[0.08] px-3 py-2 text-sm leading-6 text-ink"
                          : isSelected
                            ? "flex items-start gap-2 rounded-lg bg-danger/[0.08] px-3 py-2 text-sm leading-6 text-ink"
                            : "flex items-start gap-2 rounded-lg px-3 py-2 text-sm leading-6 text-muted"
                      }
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="mt-1 size-3.5 shrink-0 text-success" aria-hidden="true" />
                      ) : isSelected ? (
                        <CircleX className="mt-1 size-3.5 shrink-0 text-danger" aria-hidden="true" />
                      ) : (
                        <span className="mt-2.5 block size-1.5 shrink-0 rounded-full bg-white/20" aria-hidden="true" />
                      )}
                      <span>
                        {option}
                        {isCorrect && <span className="ml-1.5 text-xs font-medium text-success">Correct answer</span>}
                        {isSelected && !isCorrect && (
                          <span className="ml-1.5 text-xs font-medium text-danger">Your answer</span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 rounded-lg bg-white/[0.03] px-3 py-2 text-[13px] leading-6 text-ink-2">
                <span className="font-medium text-ink">Why: </span>
                {answer.explanation}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-col-reverse gap-2 pt-4 sm:flex-row sm:justify-end">
        {!result.passed ? (
          <Button variant="secondary" onClick={onRetry}>
            <RotateCcw className="size-4" aria-hidden="true" /> Retry quiz
          </Button>
        ) : (
          <Button variant="ghost" asChild>
            <Link href={`/catalog/${objectId}`} onClick={onClose}>
              View {objectName} details
            </Link>
          </Button>
        )}
        <Button onClick={onClose} data-testid="quiz-done-button">
          Back to object
        </Button>
      </div>
    </div>
  );
}
