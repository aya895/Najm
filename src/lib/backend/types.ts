import type { SavedEventSnapshot } from "@/lib/events/types";
import type { BadgeCode } from "@/lib/gamification/badges";
import { FIRST_PASS_NOTICE } from "@/lib/gamification/rules";

export type BackendKind = "local" | "supabase";

export type AuthUser = {
  id: string;
  email: string;
};

export type Profile = {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  locationLabel: string | null;
  timezone: string | null;
  bortleEstimate: number | null;
  bortleSource: "user" | "dataset" | null;
  birthDate: string | null;
  reminderLeadMinutes: number;
  onboardedAt: string | null;
};

export type ProfilePatch = {
  displayName?: string | null;
  avatarUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  locationLabel?: string | null;
  timezone?: string | null;
  bortleEstimate?: number | null;
  bortleSource?: "user" | "dataset" | null;
  birthDate?: string | null;
  reminderLeadMinutes?: number;
  onboarded?: boolean;
};

export type ObjectProgress = {
  objectId: string;
  exploredAt: string | null;
  unlockedAt: string | null;
  bestScore: number | null;
  attempts: number;
  lastAttemptAt: string | null;
};

export type ProgressSummary = {
  totalXp: number;
  level: number;
  progress: ObjectProgress[];
  badgeCodes: BadgeCode[];
  favoriteIds: string[];
  savedEventKeys: string[];
};

export type RecordViewResult = {
  available: boolean;
  requiredLevel: number;
  explored: boolean;
  unlocked: boolean;
};

export type QuizQuestionPublic = {
  /** Stable question id, e.g. "jupiter-q1". */
  id: string;
  prompt: string;
  /** Options in display order (shuffled per request). */
  options: string[];
  /** For each displayed option, its original 0–3 index. Submit the original index back. */
  originalIndexes: number[];
  difficulty: "easy" | "medium";
};

export type QuizPayload = {
  objectId: string;
  questions: QuizQuestionPublic[];
  rulesNotice: string;
};

export type QuizAnswerInput = {
  questionId: string;
  /** The original (0–3) option index, not the displayed position. */
  selectedIndex: number;
};

export type QuizReviewAnswer = {
  questionId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  selectedIndex: number | null;
  correct: boolean;
  explanation: string;
};

export type NewlyAvailable = {
  id: string;
  name: string;
  requiredLevel: number;
};

export type QuizSubmitResult = {
  objectId: string;
  score: number;
  outOf: number;
  passed: boolean;
  answers: QuizReviewAnswer[];
  /** True when the object is unlocked after this attempt (including already unlocked). */
  unlocked: boolean;
  /** True when this attempt was the first successful pass (unlock + XP). */
  firstPass: boolean;
  /** 100 on the first successful pass; 0 otherwise. */
  xpAwarded: number;
  leveledUp: boolean;
  previousLevel: number;
  newLevel: number;
  newlyAvailable: NewlyAvailable[];
  newBadges: BadgeCode[];
  totalXp: number;
  level: number;
  /** True when the object had already been unlocked before this attempt (practice only). */
  practiceOnly: boolean;
};

export type SavedEventRecord = {
  eventKey: string;
  snapshot: SavedEventSnapshot;
  remindAt: string | null;
  createdAt: string;
};

export type SaveEventInput = {
  eventKey: string;
  snapshot: SavedEventSnapshot;
  remindAt: string | null;
};

export type SaveEventResult = {
  saved: boolean;
  newBadges: BadgeCode[];
};

export type SignUpInput = {
  email: string;
  password: string;
  displayName?: string | null;
  /** Where the auth provider should send the visitor after e-mail confirmation. */
  emailRedirectTo?: string | null;
};

export type SignInInput = {
  email: string;
  password: string;
};

export type AuthResult = {
  user: AuthUser;
  /** True when the provider requires e-mail confirmation before the user can sign in (Supabase setting). */
  needsEmailConfirmation?: boolean;
};

export type BackendErrorCode =
  | "UNAUTHENTICATED"
  | "LEVEL_LOCKED"
  | "NOT_EXPLORED"
  | "NOT_FOUND"
  | "INVALID_INPUT"
  | "EMAIL_TAKEN"
  | "INVALID_CREDENTIALS"
  | "WEAK_PASSWORD"
  | "PROVIDER_ERROR";

export class BackendError extends Error {
  readonly code: BackendErrorCode;
  readonly details?: Record<string, unknown>;
  constructor(code: BackendErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "BackendError";
    this.code = code;
    this.details = details;
  }
}

/** Public quiz rules notice mirrored by `get_object_quiz` in SQL. */
export function quizRulesNotice(): string {
  return FIRST_PASS_NOTICE;
}

export interface SkyBackend {
  readonly kind: BackendKind;
  readonly auth: {
    signUp(input: SignUpInput): Promise<AuthResult>;
    signIn(input: SignInInput): Promise<AuthResult>;
    signOut(): Promise<void>;
    getUser(): Promise<AuthUser | null>;
  };
  getProfile(): Promise<Profile | null>;
  updateProfile(patch: ProfilePatch): Promise<Profile>;
  getProgress(): Promise<ProgressSummary | null>;
  recordObjectView(objectId: string): Promise<RecordViewResult>;
  getObjectQuiz(objectId: string): Promise<QuizPayload>;
  submitObjectQuiz(objectId: string, answers: QuizAnswerInput[]): Promise<QuizSubmitResult>;
  toggleFavorite(objectId: string): Promise<{ favorited: boolean }>;
  saveEvent(input: SaveEventInput): Promise<SaveEventResult>;
  removeSavedEvent(eventKey: string): Promise<void>;
  updateSavedEventReminder(eventKey: string, remindAt: string | null): Promise<void>;
  getSavedEvents(): Promise<SavedEventRecord[]>;
  getApodCache(date: string): Promise<unknown | null>;
  setApodCache(date: string, payload: unknown): Promise<void>;
}
