"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getBackend } from "@/lib/backend/server";
import { BackendError, type QuizPayload, type QuizSubmitResult } from "@/lib/backend/types";

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid object id.")
  .max(60);

const answersSchema = z
  .array(
    z.object({
      questionId: z.string().trim().min(1).max(80),
      selectedIndex: z.number().int().min(0).max(3),
    }),
  )
  .max(10);

export type StartQuizResult =
  | { ok: true; quiz: QuizPayload }
  | { ok: false; code: string; message: string; requiredLevel?: number };

/**
 * Fetch the shuffled, answer-key-free quiz for an object the user has explored.
 * The server enforces authentication, the level gate and the "viewed first" rule.
 */
export async function startQuizAction(objectId: string): Promise<StartQuizResult> {
  const parsed = objectIdSchema.safeParse(objectId);
  if (!parsed.success) return { ok: false, code: "INVALID_INPUT", message: "That catalog object is not valid." };
  try {
    const backend = await getBackend();
    const quiz = await backend.getObjectQuiz(parsed.data);
    return { ok: true, quiz };
  } catch (error) {
    if (error instanceof BackendError) {
      const requiredLevel =
        typeof error.details?.requiredLevel === "number" ? (error.details.requiredLevel as number) : undefined;
      const message =
        error.code === "UNAUTHENTICATED" ? "Sign in to start this challenge and track your progress." : error.message;
      return { ok: false, code: error.code, message, requiredLevel };
    }
    return {
      ok: false,
      code: "PROVIDER_ERROR",
      message: "The challenge could not be loaded right now. Please try again.",
    };
  }
}

export type SubmitQuizActionResult =
  | { ok: true; result: QuizSubmitResult }
  | { ok: false; code: string; message: string };

/**
 * Submit answers for server-side grading. All XP, unlocks, level-ups and badges are decided by
 * the backend in one transaction; the client never sees answer keys before submitting.
 */
export async function submitQuizAction(objectId: string, answers: unknown): Promise<SubmitQuizActionResult> {
  const parsedId = objectIdSchema.safeParse(objectId);
  if (!parsedId.success) return { ok: false, code: "INVALID_INPUT", message: "That catalog object is not valid." };
  const parsedAnswers = answersSchema.safeParse(answers);
  if (!parsedAnswers.success) {
    return { ok: false, code: "INVALID_INPUT", message: "Submit an answer for each of the five questions." };
  }
  try {
    const backend = await getBackend();
    const result = await backend.submitObjectQuiz(parsedId.data, parsedAnswers.data);
    revalidatePath("/observatory");
    revalidatePath("/catalog");
    return { ok: true, result };
  } catch (error) {
    if (error instanceof BackendError) {
      const message = error.code === "UNAUTHENTICATED" ? "Sign in to submit your answers." : error.message;
      return { ok: false, code: error.code, message };
    }
    return {
      ok: false,
      code: "PROVIDER_ERROR",
      message: "Your answers could not be submitted right now. Please try again.",
    };
  }
}
