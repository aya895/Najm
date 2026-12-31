import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { evaluateQuizBadges, type BadgeCode } from "@/lib/gamification/badges";
import {
  availableCount,
  QUIZ_PASS_SCORE,
  QUIZ_QUESTION_COUNT,
  XP_PER_UNLOCK,
  xpLevel,
} from "@/lib/gamification/levels";
import { FIRST_PASS_NOTICE } from "@/lib/gamification/rules";
import type { ObjectCategory } from "@/features/catalog/types";
import type { SavedEventSnapshot } from "@/lib/events/types";
import {
  BackendError,
  type AuthResult,
  type AuthUser,
  type NewlyAvailable,
  type ObjectProgress,
  type Profile,
  type ProfilePatch,
  type ProgressSummary,
  type QuizAnswerInput,
  type QuizPayload,
  type QuizQuestionPublic,
  type QuizReviewAnswer,
  type QuizSubmitResult,
  type RecordViewResult,
  type SaveEventInput,
  type SaveEventResult,
  type SavedEventRecord,
  type SignInInput,
  type SignUpInput,
  type SkyBackend,
} from "./types";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type UserRow = { id: string; email: string; password_hash: string; password_salt: string };
type ProfileRow = {
  user_id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  latitude: number | null;
  longitude: number | null;
  location_label: string | null;
  timezone: string | null;
  bortle_estimate: number | null;
  bortle_source: "user" | "dataset" | null;
  birth_date: string | null;
  reminder_lead_minutes: number;
  onboarded_at: string | null;
};
type ProgressRow = {
  object_id: string;
  explored_at: string | null;
  unlocked_at: string | null;
  best_score: number | null;
  attempts: number;
  last_attempt_at: string | null;
};
type QuestionRow = {
  object_id: string;
  position: number;
  id: string;
  prompt: string;
  options: string;
  correct_index: number;
  explanation: string;
  difficulty: "easy" | "medium";
};
type ObjectRow = { id: string; name: string; category: ObjectCategory; required_level: number; sort_order: number };
type CachedQuestion = {
  id: string;
  prompt: string;
  options: string[];
  /** Deterministic display order of the authored option indexes. */
  order: number[];
  correctIndex: number;
  explanation: string;
  difficulty: "easy" | "medium";
};
type SavedEventRow = { event_key: string; event_snapshot: string; remind_at: string | null; created_at: string };

export type LocalBackendOptions = {
  db: DatabaseSync;
  /** Raw session token from the request cookie (or null). */
  token?: string | null;
  /** Called when a session is created or destroyed so the HTTP layer can set/clear its cookie. */
  onSessionToken?: (token: string | null) => void | Promise<void>;
  /** Injectable clock for tests. */
  now?: () => Date;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

function isRealDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function stableHash(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Deterministic option order per question: stable across requests and cacheable. */
function stableOptionOrder(seed: string, count: number): number[] {
  return Array.from({ length: count }, (_, index) => index).sort((a, b) => {
    const ka = stableHash(`${seed}:${a}`);
    const kb = stableHash(`${seed}:${b}`);
    return ka === kb ? a - b : ka - kb;
  });
}

/**
 * Built-in SQLite backend. All grading, XP, level and badge rules are computed here on the
 * server; the browser only ever receives public projections. Methods throw `BackendError`
 * with a typed code so UI layers can map them to friendly messages.
 */
export class LocalBackend implements SkyBackend {
  readonly kind = "local" as const;
  private readonly db: DatabaseSync;
  private token: string | null;
  private readonly onSessionToken?: (token: string | null) => void | Promise<void>;
  private readonly now: () => Date;
  /**
   * Per-instance cache of the static quiz bank (questions, parsed options, answer keys and
   * display order). Per-user best scores, attempts and unlocks are never cached here — they
   * are always read from and written to `user_object_progress`.
   */
  private readonly quizCache = new Map<string, CachedQuestion[]>();

  constructor(options: LocalBackendOptions) {
    this.db = options.db;
    this.token = options.token ?? null;
    this.onSessionToken = options.onSessionToken;
    this.now = options.now ?? (() => new Date());
  }

  private nowIso(): string {
    return this.now().toISOString();
  }

  // -------------------------------------------------------------------------
  // Auth
  // -------------------------------------------------------------------------

  private createSession(userId: string): string {
    const token = randomBytes(32).toString("hex");
    const now = this.now();
    this.db
      .prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
      .run(hashToken(token), userId, new Date(now.getTime() + SESSION_TTL_MS).toISOString(), now.toISOString());
    // Opportunistic cleanup of expired sessions.
    this.db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now.toISOString());
    return token;
  }

  private async issueSession(userId: string): Promise<void> {
    const token = this.createSession(userId);
    this.token = token;
    if (this.onSessionToken) await this.onSessionToken(token);
  }

  private requireUserId(): string {
    const user = this.getUserSync();
    if (!user) throw new BackendError("UNAUTHENTICATED", "Please sign in to continue.");
    return user.id;
  }

  private getUserSync(): AuthUser | null {
    if (!this.token) return null;
    const row = this.db
      .prepare(
        `SELECT u.id AS id, u.email AS email, s.expires_at AS expires_at
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ?`,
      )
      .get(hashToken(this.token)) as { id: string; email: string; expires_at: string } | undefined;
    if (!row) return null;
    if (row.expires_at <= this.nowIso()) {
      this.db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(this.token));
      return null;
    }
    return { id: row.id, email: row.email };
  }

  readonly auth: SkyBackend["auth"] = {
    signUp: async (input: SignUpInput): Promise<AuthResult> => {
      const email = (input.email ?? "").trim().toLowerCase();
      const password = input.password ?? "";
      if (!EMAIL_RE.test(email) || email.length > 254) {
        throw new BackendError("INVALID_INPUT", "Enter a valid e-mail address.");
      }
      if (password.length < 8) {
        throw new BackendError("WEAK_PASSWORD", "Use a password of at least 8 characters.");
      }
      if (password.length > 200) {
        throw new BackendError("INVALID_INPUT", "That password is too long.");
      }
      const existing = this.db.prepare("SELECT id FROM users WHERE email = ?").get(email);
      if (existing) throw new BackendError("EMAIL_TAKEN", "An account with this e-mail already exists.");

      const displayName = input.displayName?.trim() ? input.displayName.trim().slice(0, 60) : null;
      const salt = randomBytes(16).toString("hex");
      const hash = scryptSync(password, salt, 64).toString("hex");
      const id = randomUUID();
      const now = this.nowIso();
      this.db.exec("BEGIN IMMEDIATE");
      try {
        this.db
          .prepare("INSERT INTO users (id, email, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?)")
          .run(id, email, hash, salt, now);
        // Mirrors the `handle_new_user` trigger in Supabase.
        this.db
          .prepare("INSERT INTO profiles (user_id, display_name, created_at, updated_at) VALUES (?, ?, ?, ?)")
          .run(id, displayName, now, now);
        this.db.exec("COMMIT");
      } catch (error) {
        this.db.exec("ROLLBACK");
        throw error;
      }
      await this.issueSession(id);
      return { user: { id, email } };
    },

    signIn: async (input: SignInInput): Promise<AuthResult> => {
      const email = (input.email ?? "").trim().toLowerCase();
      const password = input.password ?? "";
      const row = this.db
        .prepare("SELECT id, email, password_hash, password_salt FROM users WHERE email = ?")
        .get(email) as UserRow | undefined;
      if (!row) throw new BackendError("INVALID_CREDENTIALS", "Incorrect e-mail or password.");
      const candidate = scryptSync(password, row.password_salt, 64);
      const expected = Buffer.from(row.password_hash, "hex");
      if (candidate.length !== expected.length || !timingSafeEqual(candidate, expected)) {
        throw new BackendError("INVALID_CREDENTIALS", "Incorrect e-mail or password.");
      }
      await this.issueSession(row.id);
      return { user: { id: row.id, email: row.email } };
    },

    signOut: async (): Promise<void> => {
      if (this.token) {
        this.db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(this.token));
      }
      this.token = null;
      if (this.onSessionToken) await this.onSessionToken(null);
    },

    getUser: async (): Promise<AuthUser | null> => this.getUserSync(),
  };

  // -------------------------------------------------------------------------
  // Profile
  // -------------------------------------------------------------------------

  private profileRow(userId: string): ProfileRow {
    let row = this.db
      .prepare(
        `SELECT p.user_id, u.email, p.display_name, p.avatar_url, p.latitude, p.longitude, p.location_label, p.timezone,
                p.bortle_estimate, p.bortle_source, p.birth_date, p.reminder_lead_minutes, p.onboarded_at
         FROM profiles p JOIN users u ON u.id = p.user_id WHERE p.user_id = ?`,
      )
      .get(userId) as ProfileRow | undefined;
    if (!row) {
      const now = this.nowIso();
      this.db
        .prepare("INSERT OR IGNORE INTO profiles (user_id, created_at, updated_at) VALUES (?, ?, ?)")
        .run(userId, now, now);
      row = this.db
        .prepare(
          `SELECT p.user_id, u.email, p.display_name, p.avatar_url, p.latitude, p.longitude, p.location_label, p.timezone,
                  p.bortle_estimate, p.bortle_source, p.birth_date, p.reminder_lead_minutes, p.onboarded_at
           FROM profiles p JOIN users u ON u.id = p.user_id WHERE p.user_id = ?`,
        )
        .get(userId) as ProfileRow;
    }
    return row;
  }

  private toProfile(row: ProfileRow): Profile {
    return {
      id: row.user_id,
      email: row.email,
      displayName: row.display_name,
      avatarUrl: row.avatar_url ?? null,
      latitude: row.latitude,
      longitude: row.longitude,
      locationLabel: row.location_label,
      timezone: row.timezone,
      bortleEstimate: row.bortle_estimate,
      bortleSource: row.bortle_source,
      birthDate: row.birth_date,
      reminderLeadMinutes: row.reminder_lead_minutes,
      onboardedAt: row.onboarded_at,
    };
  }

  async getProfile(): Promise<Profile | null> {
    const user = this.getUserSync();
    if (!user) return null;
    return this.toProfile(this.profileRow(user.id));
  }

  async updateProfile(patch: ProfilePatch): Promise<Profile> {
    const userId = this.requireUserId();
    const current = this.profileRow(userId);
    const sets: string[] = [];
    const values: SQLInputValue[] = [];
    const set = (column: string, value: SQLInputValue) => {
      sets.push(`${column} = ?`);
      values.push(value);
    };

    if (patch.displayName !== undefined) {
      const name = patch.displayName?.trim() ?? "";
      if (name.length > 60) throw new BackendError("INVALID_INPUT", "Display name is too long.");
      set("display_name", name.length > 0 ? name : null);
    }
    if (patch.avatarUrl !== undefined) {
      if (patch.avatarUrl === null || patch.avatarUrl === "") {
        set("avatar_url", null);
      } else {
        const value = patch.avatarUrl.trim();
        const isSafeDataImage = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value);
        const isSafeHttps = /^https:\/\/[^\s]+$/.test(value);
        if ((!isSafeDataImage && !isSafeHttps) || value.length > 650_000) {
          throw new BackendError("INVALID_INPUT", "Upload a PNG, JPEG, WebP, or GIF image under 450 KB.");
        }
        set("avatar_url", value);
      }
    }
    if (patch.latitude !== undefined || patch.longitude !== undefined) {
      const lat = patch.latitude === undefined ? current.latitude : patch.latitude;
      const lng = patch.longitude === undefined ? current.longitude : patch.longitude;
      if (lat == null || lng == null) {
        if (patch.latitude === null || patch.longitude === null) {
          // Explicitly clearing location: both coordinates go together.
          set("latitude", null);
          set("longitude", null);
        }
      } else {
        if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
          throw new BackendError("INVALID_INPUT", "Latitude must be between −90° and +90°.");
        }
        if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
          throw new BackendError("INVALID_INPUT", "Longitude must be between −180° and +180°.");
        }
        set("latitude", Math.round(lat * 10000) / 10000);
        set("longitude", Math.round(lng * 10000) / 10000);
      }
    }
    if (patch.locationLabel !== undefined) {
      const label = patch.locationLabel?.trim() ?? "";
      if (label.length > 120) throw new BackendError("INVALID_INPUT", "Location label is too long.");
      set("location_label", label.length > 0 ? label : null);
    }
    if (patch.timezone !== undefined) {
      if (patch.timezone === null) {
        set("timezone", null);
      } else if (!isValidTimeZone(patch.timezone)) {
        throw new BackendError("INVALID_INPUT", "Unknown time zone.");
      } else {
        set("timezone", patch.timezone);
      }
    }
    if (patch.bortleEstimate !== undefined) {
      if (patch.bortleEstimate === null) {
        set("bortle_estimate", null);
      } else if (!Number.isInteger(patch.bortleEstimate) || patch.bortleEstimate < 1 || patch.bortleEstimate > 9) {
        throw new BackendError("INVALID_INPUT", "Bortle class must be between 1 and 9.");
      } else {
        set("bortle_estimate", patch.bortleEstimate);
      }
    }
    if (patch.bortleSource !== undefined) {
      if (patch.bortleSource !== null && patch.bortleSource !== "user" && patch.bortleSource !== "dataset") {
        throw new BackendError("INVALID_INPUT", "Invalid Bortle source.");
      }
      set("bortle_source", patch.bortleSource);
    }
    if (patch.birthDate !== undefined) {
      if (patch.birthDate === null) {
        set("birth_date", null);
      } else {
        const today = this.nowIso().slice(0, 10);
        if (!isRealDate(patch.birthDate)) throw new BackendError("INVALID_INPUT", "Enter a valid birth date.");
        if (patch.birthDate > today) throw new BackendError("INVALID_INPUT", "Birth date cannot be in the future.");
        if (patch.birthDate < "1900-01-01") throw new BackendError("INVALID_INPUT", "Birth date must be after 1900.");
        set("birth_date", patch.birthDate);
      }
    }
    if (patch.reminderLeadMinutes !== undefined) {
      const minutes = patch.reminderLeadMinutes;
      if (!Number.isInteger(minutes) || minutes < 0 || minutes > 10080) {
        throw new BackendError("INVALID_INPUT", "Reminder lead time must be between 0 and 10080 minutes.");
      }
      set("reminder_lead_minutes", minutes);
    }
    if (patch.onboarded) {
      set("onboarded_at", current.onboarded_at ?? this.nowIso());
    }

    set("updated_at", this.nowIso());
    values.push(userId);
    this.db.prepare(`UPDATE profiles SET ${sets.join(", ")} WHERE user_id = ?`).run(...values);
    return this.toProfile(this.profileRow(userId));
  }

  // -------------------------------------------------------------------------
  // Progress & quiz
  // -------------------------------------------------------------------------

  private totalXp(userId: string): number {
    const row = this.db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM xp_events WHERE user_id = ?")
      .get(userId) as { total: number };
    return Number(row.total ?? 0);
  }

  async getProgress(): Promise<ProgressSummary | null> {
    const user = this.getUserSync();
    if (!user) return null;
    const progress = this.db
      .prepare(
        `SELECT object_id, explored_at, unlocked_at, best_score, attempts, last_attempt_at
         FROM user_object_progress WHERE user_id = ?
         ORDER BY object_id`,
      )
      .all(user.id) as unknown as ProgressRow[];
    const badges = this.db
      .prepare("SELECT badge_code FROM user_badges WHERE user_id = ? ORDER BY awarded_at, badge_code")
      .all(user.id) as unknown as { badge_code: BadgeCode }[];
    const favorites = this.db
      .prepare("SELECT object_id FROM favorite_objects WHERE user_id = ? ORDER BY created_at")
      .all(user.id) as unknown as { object_id: string }[];
    const saved = this.db
      .prepare("SELECT event_key FROM saved_events WHERE user_id = ? ORDER BY created_at")
      .all(user.id) as unknown as { event_key: string }[];
    const totalXp = this.totalXp(user.id);
    const mapped: ObjectProgress[] = progress.map((row) => ({
      objectId: row.object_id,
      exploredAt: row.explored_at,
      unlockedAt: row.unlocked_at,
      bestScore: row.best_score,
      attempts: row.attempts,
      lastAttemptAt: row.last_attempt_at,
    }));
    return {
      totalXp,
      level: xpLevel(totalXp),
      progress: mapped,
      badgeCodes: badges.map((b) => b.badge_code),
      favoriteIds: favorites.map((f) => f.object_id),
      savedEventKeys: saved.map((s) => s.event_key),
    };
  }

  async recordObjectView(objectId: string): Promise<RecordViewResult> {
    const userId = this.requireUserId();
    const object = this.db
      .prepare("SELECT id, name, category, required_level, sort_order FROM catalog_objects WHERE id = ?")
      .get(objectId) as ObjectRow | undefined;
    if (!object) throw new BackendError("NOT_FOUND", "That catalog object does not exist.");
    const level = xpLevel(this.totalXp(userId));
    if (object.required_level > level) {
      return { available: false, requiredLevel: object.required_level, explored: false, unlocked: false };
    }
    const now = this.nowIso();
    this.db
      .prepare(
        `INSERT INTO user_object_progress (user_id, object_id, explored_at) VALUES (?, ?, ?)
         ON CONFLICT (user_id, object_id) DO UPDATE SET explored_at = COALESCE(explored_at, excluded.explored_at)`,
      )
      .run(userId, objectId, now);
    const row = this.db
      .prepare("SELECT explored_at, unlocked_at FROM user_object_progress WHERE user_id = ? AND object_id = ?")
      .get(userId, objectId) as { explored_at: string | null; unlocked_at: string | null };
    return {
      available: true,
      requiredLevel: object.required_level,
      explored: row.explored_at != null,
      unlocked: row.unlocked_at != null,
    };
  }

  private objectQuestions(objectId: string): CachedQuestion[] {
    const cached = this.quizCache.get(objectId);
    if (cached) return cached;
    const rows = this.db
      .prepare(
        `SELECT object_id, position, id, prompt, options, correct_index, explanation, difficulty
         FROM quiz_questions WHERE object_id = ? ORDER BY position`,
      )
      .all(objectId) as unknown as QuestionRow[];
    const questions: CachedQuestion[] = rows.map((row) => {
      const options = JSON.parse(row.options) as string[];
      return {
        id: row.id,
        prompt: row.prompt,
        options,
        order: stableOptionOrder(`${objectId}:${row.id}`, options.length),
        correctIndex: row.correct_index,
        explanation: row.explanation,
        difficulty: row.difficulty,
      };
    });
    this.quizCache.set(objectId, questions);
    return questions;
  }

  async getObjectQuiz(objectId: string): Promise<QuizPayload> {
    const userId = this.requireUserId();
    const object = this.db
      .prepare("SELECT id, name, category, required_level, sort_order FROM catalog_objects WHERE id = ?")
      .get(objectId) as ObjectRow | undefined;
    if (!object) throw new BackendError("NOT_FOUND", "That catalog object does not exist.");
    const level = xpLevel(this.totalXp(userId));
    if (object.required_level > level) {
      throw new BackendError("LEVEL_LOCKED", `This object unlocks at Level ${object.required_level}.`, {
        requiredLevel: object.required_level,
      });
    }
    const progress = this.db
      .prepare("SELECT explored_at FROM user_object_progress WHERE user_id = ? AND object_id = ?")
      .get(userId, objectId) as { explored_at: string | null } | undefined;
    if (!progress?.explored_at) {
      throw new BackendError("NOT_EXPLORED", "Open this object's page before starting its quiz.");
    }
    const rows = this.objectQuestions(objectId);
    if (rows.length !== QUIZ_QUESTION_COUNT) {
      throw new BackendError("PROVIDER_ERROR", "This quiz is not fully configured yet.");
    }
    const questions: QuizQuestionPublic[] = rows.map((row) => ({
      id: row.id,
      prompt: row.prompt,
      options: row.order.map((index) => row.options[index]),
      originalIndexes: row.order,
      difficulty: row.difficulty,
    }));
    // Public projection only: never include correctIndex or explanations here.
    return { objectId, questions, rulesNotice: FIRST_PASS_NOTICE };
  }

  private evaluateUserBadges(userId: string, alreadyAwarded: Set<BadgeCode>): BadgeCode[] {
    const unlocked = this.db
      .prepare(
        `SELECT p.object_id, p.best_score, c.category
         FROM user_object_progress p JOIN catalog_objects c ON c.id = p.object_id
         WHERE p.user_id = ? AND p.unlocked_at IS NOT NULL`,
      )
      .all(userId) as unknown as { object_id: string; best_score: number | null; category: ObjectCategory }[];
    const bestScores: Record<string, number> = {};
    for (const row of unlocked) {
      if (row.best_score != null) bestScores[row.object_id] = row.best_score;
    }
    const earned = evaluateQuizBadges({
      unlockedIds: unlocked.map((u) => u.object_id),
      unlockedCategories: unlocked.map((u) => u.category),
      bestScores,
    });
    const newly: BadgeCode[] = [];
    const insert = this.db.prepare(
      "INSERT OR IGNORE INTO user_badges (user_id, badge_code, awarded_at) VALUES (?, ?, ?)",
    );
    for (const code of earned) {
      if (alreadyAwarded.has(code)) continue;
      const result = insert.run(userId, code, this.nowIso());
      if (Number(result.changes) > 0) {
        newly.push(code);
        alreadyAwarded.add(code);
      }
    }
    return newly;
  }

  async submitObjectQuiz(objectId: string, answers: QuizAnswerInput[]): Promise<QuizSubmitResult> {
    const userId = this.requireUserId();
    const object = this.db
      .prepare("SELECT id, name, category, required_level, sort_order FROM catalog_objects WHERE id = ?")
      .get(objectId) as ObjectRow | undefined;
    if (!object) throw new BackendError("NOT_FOUND", "That catalog object does not exist.");

    const rows = this.objectQuestions(objectId);
    const byId = new Map(rows.map((row) => [row.id, row]));

    // ---- Input validation (before taking the write lock) ----
    if (!Array.isArray(answers) || answers.length !== QUIZ_QUESTION_COUNT) {
      throw new BackendError("INVALID_INPUT", `Submit exactly ${QUIZ_QUESTION_COUNT} answers.`);
    }
    const seen = new Set<string>();
    const normalized: { question: CachedQuestion; selectedIndex: number }[] = [];
    for (const answer of answers) {
      if (!answer || typeof answer.questionId !== "string" || seen.has(answer.questionId)) {
        throw new BackendError("INVALID_INPUT", "Each question must be answered exactly once.");
      }
      const question = byId.get(answer.questionId);
      if (!question) throw new BackendError("INVALID_INPUT", "Unknown question for this object.");
      if (!Number.isInteger(answer.selectedIndex) || answer.selectedIndex < 0 || answer.selectedIndex > 3) {
        throw new BackendError("INVALID_INPUT", "Invalid option selected.");
      }
      seen.add(answer.questionId);
      normalized.push({ question, selectedIndex: answer.selectedIndex });
    }

    this.db.exec("BEGIN IMMEDIATE");
    try {
      const beforeLevel = xpLevel(this.totalXp(userId));
      if (object.required_level > beforeLevel) {
        throw new BackendError("LEVEL_LOCKED", `This object unlocks at Level ${object.required_level}.`, {
          requiredLevel: object.required_level,
        });
      }
      // Lock/ensure the progress row (SQLite serialises writers with BEGIN IMMEDIATE).
      this.db
        .prepare("INSERT OR IGNORE INTO user_object_progress (user_id, object_id) VALUES (?, ?)")
        .run(userId, objectId);
      const progress = this.db
        .prepare(
          "SELECT explored_at, unlocked_at, best_score, attempts FROM user_object_progress WHERE user_id = ? AND object_id = ?",
        )
        .get(userId, objectId) as {
        explored_at: string | null;
        unlocked_at: string | null;
        best_score: number | null;
        attempts: number;
      };
      if (!progress.explored_at) {
        throw new BackendError("NOT_EXPLORED", "Open this object's page before starting its quiz.");
      }

      const wasUnlocked = progress.unlocked_at != null;
      const now = this.nowIso();
      let score = 0;
      const review: QuizReviewAnswer[] = normalized.map(({ question, selectedIndex }) => {
        const correct = selectedIndex === question.correctIndex;
        if (correct) score++;
        return {
          questionId: question.id,
          prompt: question.prompt,
          options: question.options,
          correctIndex: question.correctIndex,
          selectedIndex,
          correct,
          explanation: question.explanation,
        };
      });
      const passed = score >= QUIZ_PASS_SCORE;

      this.db
        .prepare(
          `UPDATE user_object_progress
           SET attempts = attempts + 1,
               best_score = CASE WHEN best_score IS NULL OR ? > best_score THEN ? ELSE best_score END,
               last_attempt_at = ?
           WHERE user_id = ? AND object_id = ?`,
        )
        .run(score, score, now, userId, objectId);

      let firstPass = false;
      let xpAwarded = 0;
      let unlocked = wasUnlocked;
      if (passed && !wasUnlocked) {
        this.db
          .prepare("UPDATE user_object_progress SET unlocked_at = ? WHERE user_id = ? AND object_id = ?")
          .run(now, userId, objectId);
        unlocked = true;
        // Ledger uniqueness (user_id, source_type, source_id) guarantees XP is awarded at most once.
        const ledger = this.db
          .prepare(
            `INSERT INTO xp_events (user_id, source_type, source_id, amount, created_at)
             VALUES (?, 'object_unlocked', ?, ?, ?)
             ON CONFLICT (user_id, source_type, source_id) DO NOTHING`,
          )
          .run(userId, objectId, XP_PER_UNLOCK, now);
        if (Number(ledger.changes) > 0) {
          firstPass = true;
          xpAwarded = XP_PER_UNLOCK;
        }
      }

      const totalXp = this.totalXp(userId);
      const level = xpLevel(totalXp);
      const leveledUp = level > beforeLevel;
      let newlyAvailable: NewlyAvailable[] = [];
      if (leveledUp) {
        // Only report objects newly covered by this level-up (the 2 per level that just opened).
        const rowsAvail = this.db
          .prepare(
            "SELECT id, name, required_level FROM catalog_objects WHERE required_level > ? AND required_level <= ? ORDER BY sort_order",
          )
          .all(beforeLevel, level) as unknown as { id: string; name: string; required_level: number }[];
        const cap = availableCount(level);
        newlyAvailable = rowsAvail
          .filter((row) => row.required_level === level)
          .slice(0, Math.max(0, cap - availableCount(beforeLevel)))
          .map((row) => ({ id: row.id, name: row.name, requiredLevel: row.required_level }));
      }

      const existingBadges = new Set(
        (
          this.db.prepare("SELECT badge_code FROM user_badges WHERE user_id = ?").all(userId) as unknown as {
            badge_code: BadgeCode;
          }[]
        ).map((row) => row.badge_code),
      );
      const newBadges = this.evaluateUserBadges(userId, existingBadges);

      this.db.exec("COMMIT");
      return {
        objectId,
        score,
        outOf: QUIZ_QUESTION_COUNT,
        passed,
        answers: review,
        unlocked,
        firstPass,
        xpAwarded,
        leveledUp,
        previousLevel: beforeLevel,
        newLevel: level,
        newlyAvailable,
        newBadges,
        totalXp,
        level,
        practiceOnly: wasUnlocked,
      };
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  // -------------------------------------------------------------------------
  // Favorites & saved events
  // -------------------------------------------------------------------------

  async toggleFavorite(objectId: string): Promise<{ favorited: boolean }> {
    const userId = this.requireUserId();
    const object = this.db.prepare("SELECT id FROM catalog_objects WHERE id = ?").get(objectId);
    if (!object) throw new BackendError("NOT_FOUND", "That catalog object does not exist.");
    const existing = this.db
      .prepare("SELECT 1 AS x FROM favorite_objects WHERE user_id = ? AND object_id = ?")
      .get(userId, objectId);
    if (existing) {
      this.db.prepare("DELETE FROM favorite_objects WHERE user_id = ? AND object_id = ?").run(userId, objectId);
      return { favorited: false };
    }
    this.db
      .prepare("INSERT INTO favorite_objects (user_id, object_id, created_at) VALUES (?, ?, ?)")
      .run(userId, objectId, this.nowIso());
    return { favorited: true };
  }

  async saveEvent(input: SaveEventInput): Promise<SaveEventResult> {
    const userId = this.requireUserId();
    const eventKey = input.eventKey?.trim();
    if (!eventKey || !/^[a-z0-9][a-z0-9-]{2,160}$/i.test(eventKey)) {
      throw new BackendError("INVALID_INPUT", "Invalid event key.");
    }
    const snapshot = input.snapshot as SavedEventSnapshot | undefined;
    if (
      !snapshot ||
      typeof snapshot !== "object" ||
      typeof snapshot.title !== "string" ||
      typeof snapshot.peakUtc !== "string" ||
      typeof snapshot.category !== "string"
    ) {
      throw new BackendError("INVALID_INPUT", "Invalid event snapshot.");
    }
    let remindAt: string | null = null;
    if (input.remindAt != null) {
      const d = new Date(input.remindAt);
      if (Number.isNaN(d.getTime())) throw new BackendError("INVALID_INPUT", "Invalid reminder time.");
      remindAt = d.toISOString();
    }
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db
        .prepare(
          `INSERT INTO saved_events (user_id, event_key, event_snapshot, remind_at, created_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (user_id, event_key) DO UPDATE SET event_snapshot = excluded.event_snapshot, remind_at = excluded.remind_at`,
        )
        .run(userId, eventKey, JSON.stringify(snapshot), remindAt, this.nowIso());
      const already = this.db
        .prepare("SELECT 1 AS x FROM user_badges WHERE user_id = ? AND badge_code = 'night_planner'")
        .get(userId);
      const newBadges: BadgeCode[] = [];
      if (!already) {
        const res = this.db
          .prepare("INSERT OR IGNORE INTO user_badges (user_id, badge_code, awarded_at) VALUES (?, 'night_planner', ?)")
          .run(userId, this.nowIso());
        if (Number(res.changes) > 0) newBadges.push("night_planner");
      }
      this.db.exec("COMMIT");
      return { saved: true, newBadges };
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  async removeSavedEvent(eventKey: string): Promise<void> {
    const userId = this.requireUserId();
    this.db.prepare("DELETE FROM saved_events WHERE user_id = ? AND event_key = ?").run(userId, eventKey);
  }

  async updateSavedEventReminder(eventKey: string, remindAt: string | null): Promise<void> {
    const userId = this.requireUserId();
    let normalized: string | null = null;
    if (remindAt != null) {
      const d = new Date(remindAt);
      if (Number.isNaN(d.getTime())) throw new BackendError("INVALID_INPUT", "Invalid reminder time.");
      normalized = d.toISOString();
    }
    const res = this.db
      .prepare("UPDATE saved_events SET remind_at = ? WHERE user_id = ? AND event_key = ?")
      .run(normalized, userId, eventKey);
    if (Number(res.changes) === 0) throw new BackendError("NOT_FOUND", "Saved event not found.");
  }

  async getSavedEvents(): Promise<SavedEventRecord[]> {
    const userId = this.requireUserId();
    const rows = this.db
      .prepare(
        "SELECT event_key, event_snapshot, remind_at, created_at FROM saved_events WHERE user_id = ? ORDER BY created_at DESC",
      )
      .all(userId) as unknown as SavedEventRow[];
    return rows.map((row) => ({
      eventKey: row.event_key,
      snapshot: JSON.parse(row.event_snapshot) as SavedEventSnapshot,
      remindAt: row.remind_at,
      createdAt: row.created_at,
    }));
  }

  // -------------------------------------------------------------------------
  // APOD cache
  // -------------------------------------------------------------------------

  async getApodCache(date: string): Promise<unknown | null> {
    if (!isRealDate(date)) return null;
    const row = this.db.prepare("SELECT payload FROM apod_cache WHERE apod_date = ?").get(date) as
      | { payload: string }
      | undefined;
    if (!row) return null;
    try {
      return JSON.parse(row.payload) as unknown;
    } catch {
      return null;
    }
  }

  async setApodCache(date: string, payload: unknown): Promise<void> {
    if (!isRealDate(date)) throw new BackendError("INVALID_INPUT", "Invalid APOD date.");
    this.db
      .prepare(
        `INSERT INTO apod_cache (apod_date, payload, fetched_at) VALUES (?, ?, ?)
         ON CONFLICT (apod_date) DO UPDATE SET payload = excluded.payload, fetched_at = excluded.fetched_at`,
      )
      .run(date, JSON.stringify(payload), this.nowIso());
  }
}
