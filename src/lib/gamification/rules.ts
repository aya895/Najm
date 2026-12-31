import { QUIZ_PASS_SCORE, QUIZ_QUESTION_COUNT, XP_PER_UNLOCK } from "./levels";

/**
 * The first-pass rule, disclosed BEFORE question 1 and repeated on the challenge card and result.
 * Keep this wording in sync with the database `get_object_quiz` RPC rules notice.
 */
export const FIRST_PASS_NOTICE = `This quiz has ${QUIZ_QUESTION_COUNT} questions. Score ${QUIZ_PASS_SCORE}/${QUIZ_QUESTION_COUNT} or higher to pass. Only your first pass unlocks this object and awards +${XP_PER_UNLOCK} XP — if you pass on this first quiz, that first quiz is your first pass. Retakes after passing are practice only and give no additional XP.`;

export const FIRST_PASS_SHORT =
  "First pass = first successful quiz. Retakes after passing are practice only (no extra XP).";

export const FIRST_PASS_ACK_LABEL = "I understand — Start quiz";

export const RULES_NOTICE = {
  questionCount: QUIZ_QUESTION_COUNT,
  passScore: QUIZ_PASS_SCORE,
  xpPerUnlock: XP_PER_UNLOCK,
  message: FIRST_PASS_NOTICE,
} as const;
