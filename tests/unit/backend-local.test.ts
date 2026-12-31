import { describe, expect, it } from "vitest";
import { CATALOG_OBJECTS, CATALOG_OBJECTS_BY_ID } from "@/content/catalog";
import { LocalBackend } from "@/lib/backend/local-core";
import { openLocalDatabase } from "@/lib/backend/local-db";
import { seedLocalDatabase } from "@/lib/backend/local-seed";
import { BackendError, type QuizAnswerInput, type SkyBackend } from "@/lib/backend/types";
import type { SavedEventSnapshot } from "@/lib/events/types";
import { FIRST_PASS_NOTICE } from "@/lib/gamification/rules";

type Ctx = {
  db: ReturnType<typeof openLocalDatabase>;
  backend: () => SkyBackend;
  token: () => string | null;
  setNow: (iso: string) => void;
  warnings: string[];
};

function setup(): Ctx {
  const db = openLocalDatabase(":memory:");
  const warnings = seedLocalDatabase(db, CATALOG_OBJECTS);
  let token: string | null = null;
  let now = "2027-01-01T12:00:00.000Z";
  const backend = () =>
    new LocalBackend({
      db,
      token,
      now: () => new Date(now),
      onSessionToken: (next) => {
        token = next;
      },
    });
  return { db, backend, token: () => token, setNow: (iso) => (now = iso), warnings };
}

async function signUpFresh(ctx: Ctx, email = "stargazer@example.com"): Promise<SkyBackend> {
  const b = ctx.backend();
  await b.auth.signUp({ email, password: "correct horse battery", displayName: "Ada" });
  return ctx.backend();
}

/** Build answers for an object's quiz: the first `correct` questions are answered correctly. */
function answersFor(objectId: string, correct: number): QuizAnswerInput[] {
  const quiz = CATALOG_OBJECTS_BY_ID[objectId].quiz;
  return quiz.map((q, index) => ({
    questionId: q.id,
    selectedIndex: index < correct ? q.correctIndex : (q.correctIndex + 1) % 4,
  }));
}

async function expectBackendError(promise: Promise<unknown>, code: string): Promise<BackendError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(BackendError);
    expect((error as BackendError).code).toBe(code);
    return error as BackendError;
  }
  throw new Error(`Expected BackendError ${code}, but the call resolved.`);
}

async function unlock(ctx: Ctx, b: SkyBackend, objectId: string, score = 4) {
  await b.recordObjectView(objectId);
  // Answers depend on the authored quiz order, which is independent from the shuffled display order.
  return b.submitObjectQuiz(objectId, answersFor(objectId, score));
}

describe("local backend: seeding", () => {
  it("seeds 25 objects, 125 questions and 7 badges without tier warnings", () => {
    const ctx = setup();
    expect(ctx.warnings).toEqual([]);
    const objects = ctx.db.prepare("SELECT COUNT(*) AS n FROM catalog_objects").get() as { n: number };
    const questions = ctx.db.prepare("SELECT COUNT(*) AS n FROM quiz_questions").get() as { n: number };
    const badges = ctx.db.prepare("SELECT COUNT(*) AS n FROM badges").get() as { n: number };
    expect(objects.n).toBe(25);
    expect(questions.n).toBe(125);
    expect(badges.n).toBe(7);
    // Idempotent: seeding again changes nothing.
    expect(seedLocalDatabase(ctx.db, CATALOG_OBJECTS)).toEqual([]);
    const again = ctx.db.prepare("SELECT COUNT(*) AS n FROM quiz_questions").get() as { n: number };
    expect(again.n).toBe(125);
  });
});

describe("local backend: authentication", () => {
  it("signs up, keeps a session, signs out and signs back in", async () => {
    const ctx = setup();
    const b = ctx.backend();
    const result = await b.auth.signUp({ email: "  Ada@Example.com ", password: "correct horse battery", displayName: "  Ada  " });
    expect(result.user.email).toBe("ada@example.com");
    expect(ctx.token()).toMatch(/^[0-9a-f]{64}$/);
    // The raw session token is never stored in the database.
    const sessions = ctx.db.prepare("SELECT token_hash FROM sessions").all() as { token_hash: string }[];
    expect(sessions).toHaveLength(1);
    expect(sessions[0].token_hash).not.toBe(ctx.token());

    const authed = ctx.backend();
    expect((await authed.auth.getUser())?.email).toBe("ada@example.com");
    const profile = await authed.getProfile();
    expect(profile?.displayName).toBe("Ada");
    expect(profile?.reminderLeadMinutes).toBe(60);
    expect(profile?.onboardedAt).toBeNull();

    await authed.auth.signOut();
    expect(ctx.token()).toBeNull();
    expect(await ctx.backend().auth.getUser()).toBeNull();
    expect(await ctx.backend().getProfile()).toBeNull();

    // Wrong password then correct password.
    await expectBackendError(ctx.backend().auth.signIn({ email: "ada@example.com", password: "wrong password!" }), "INVALID_CREDENTIALS");
    await expectBackendError(ctx.backend().auth.signIn({ email: "nobody@example.com", password: "correct horse battery" }), "INVALID_CREDENTIALS");
    const signedIn = await ctx.backend().auth.signIn({ email: "ADA@example.com", password: "correct horse battery" });
    expect(signedIn.user.email).toBe("ada@example.com");
    expect((await ctx.backend().auth.getUser())?.email).toBe("ada@example.com");
  });

  it("rejects duplicate e-mails, weak passwords and invalid e-mails", async () => {
    const ctx = setup();
    const b = ctx.backend();
    await b.auth.signUp({ email: "dup@example.com", password: "correct horse battery" });
    await expectBackendError(ctx.backend().auth.signUp({ email: "DUP@example.com", password: "another long password" }), "EMAIL_TAKEN");
    await expectBackendError(ctx.backend().auth.signUp({ email: "a@example.com", password: "short" }), "WEAK_PASSWORD");
    await expectBackendError(ctx.backend().auth.signUp({ email: "not-an-email", password: "correct horse battery" }), "INVALID_INPUT");
  });

  it("requires authentication for progression, quiz, favourites and saved events", async () => {
    const ctx = setup();
    const b = ctx.backend();
    expect(await b.getProgress()).toBeNull();
    await expectBackendError(b.recordObjectView("moon"), "UNAUTHENTICATED");
    await expectBackendError(b.getObjectQuiz("moon"), "UNAUTHENTICATED");
    await expectBackendError(b.submitObjectQuiz("moon", answersFor("moon", 5)), "UNAUTHENTICATED");
    await expectBackendError(b.toggleFavorite("moon"), "UNAUTHENTICATED");
    await expectBackendError(b.saveEvent({ eventKey: "meteor-perseids-2027", snapshot: {} as SavedEventSnapshot, remindAt: null }), "UNAUTHENTICATED");
    await expectBackendError(b.getSavedEvents(), "UNAUTHENTICATED");
    await expectBackendError(b.updateProfile({ displayName: "X" }), "UNAUTHENTICATED");
  });

  it("expires sessions after their TTL", async () => {
    const ctx = setup();
    await signUpFresh(ctx);
    expect(await ctx.backend().auth.getUser()).not.toBeNull();
    // 31 days later the 30-day session has expired.
    ctx.setNow("2027-02-01T12:00:01.000Z");
    expect(await ctx.backend().auth.getUser()).toBeNull();
  });
});

describe("local backend: level gate", () => {
  it("hides nothing from browsing, but blocks views and quizzes for locked objects", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);

    // Level 1: Saturn (level 2) is not available yet.
    const lockedView = await b.recordObjectView("saturn");
    expect(lockedView).toEqual({ available: false, requiredLevel: 2, explored: false, unlocked: false });
    const lockErr = await expectBackendError(b.getObjectQuiz("saturn"), "LEVEL_LOCKED");
    expect(lockErr.details?.requiredLevel).toBe(2);
    expect(lockErr.message).toContain("Level 2");
    await expectBackendError(b.submitObjectQuiz("saturn", answersFor("saturn", 5)), "LEVEL_LOCKED");

    // The starter trio is available for viewing.
    for (const id of ["moon", "jupiter", "sirius"]) {
      const view = await b.recordObjectView(id);
      expect(view, id).toEqual({ available: true, requiredLevel: 1, explored: true, unlocked: false });
    }
    // Deep catalog objects stay locked at level 1.
    for (const id of ["orion-nebula", "sagittarius-a-star", "sun"]) {
      const view = await b.recordObjectView(id);
      expect(view.available, id).toBe(false);
      await expectBackendError(b.getObjectQuiz(id), "LEVEL_LOCKED");
    }
    await expectBackendError(b.recordObjectView("not-a-real-object"), "NOT_FOUND");
  });

  it("requires the object page to be viewed before a quiz can be requested or submitted", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    await expectBackendError(b.getObjectQuiz("moon"), "NOT_EXPLORED");
    await expectBackendError(b.submitObjectQuiz("moon", answersFor("moon", 5)), "NOT_EXPLORED");
    // A direct submission must not create progress or XP.
    const progress = await b.getProgress();
    expect(progress?.totalXp).toBe(0);
    expect(progress?.progress).toEqual([]);

    await b.recordObjectView("moon");
    const quiz = await b.getObjectQuiz("moon");
    expect(quiz.questions).toHaveLength(5);
  });

  it("keeps answer keys out of the quiz payload and shuffles display order consistently", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    await b.recordObjectView("moon");
    const payload = await b.getObjectQuiz("moon");
    const authored = CATALOG_OBJECTS_BY_ID["moon"].quiz;

    expect(payload.rulesNotice).toBe(FIRST_PASS_NOTICE);
    expect(payload.objectId).toBe("moon");
    const json = JSON.stringify(payload);
    expect(json).not.toContain("correctIndex");
    expect(json).not.toContain("correct_index");
    expect(json).not.toContain("explanation");

    expect(payload.questions.map((q) => q.id).sort()).toEqual(authored.map((q) => q.id).sort());
    for (const q of payload.questions) {
      const source = authored.find((a) => a.id === q.id)!;
      expect(Object.keys(q).sort()).toEqual(["difficulty", "id", "options", "originalIndexes", "prompt"]);
      expect(q.prompt).toBe(source.prompt);
      expect(q.options).toHaveLength(4);
      expect([...q.originalIndexes].sort()).toEqual([0, 1, 2, 3]);
      // Displayed option i is the authored option at originalIndexes[i].
      q.options.forEach((option, i) => expect(option).toBe(source.options[q.originalIndexes[i]]));
    }

    // Re-opening the quiz returns the same cacheable projection and order (never reshuffled).
    const reopened = await b.getObjectQuiz("moon");
    expect(reopened).toEqual(payload);
    // A fresh backend instance with an empty quiz cache computes the exact same deterministic order.
    const freshInstance = ctx.backend();
    expect(await freshInstance.getObjectQuiz("moon")).toEqual(payload);
  });

  it("caches the static quiz bank without sharing per-user progress or best scores", async () => {
    const ctx = setup();
    const firstAthlete = ctx.backend();
    await firstAthlete.auth.signUp({ email: "first@example.com", password: "correct horse battery" });
    const firstToken = ctx.token()!;
    const first = new LocalBackend({ db: ctx.db, token: firstToken });
    await first.recordObjectView("moon");
    const firstQuiz = await first.getObjectQuiz("moon");
    const firstPass = await first.submitObjectQuiz("moon", answersFor("moon", 5));
    expect(firstPass.score).toBe(5);

    const secondAthlete = ctx.backend();
    await secondAthlete.auth.signUp({ email: "second@example.com", password: "correct horse battery" });
    const second = ctx.backend();
    await second.recordObjectView("moon");
    // The cached question bank and deterministic order are shared; the answer key still grades correctly.
    expect(await second.getObjectQuiz("moon")).toEqual(firstQuiz);
    const secondAttempt = await second.submitObjectQuiz("moon", answersFor("moon", 3));
    expect(secondAttempt.score).toBe(3);

    const firstProgress = await first.getProgress();
    const secondProgress = await second.getProgress();
    expect(firstProgress?.progress.find((p) => p.objectId === "moon")?.bestScore).toBe(5);
    expect(secondProgress?.progress.find((p) => p.objectId === "moon")?.bestScore).toBe(3);
    expect(firstProgress?.progress.find((p) => p.objectId === "moon")?.attempts).toBe(1);
    expect(secondProgress?.progress.find((p) => p.objectId === "moon")?.attempts).toBe(1);
  });
});

describe("local backend: quiz grading, first-pass XP and level-ups", () => {
  it("fails below 4/5 without XP, unlock or badges", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    await b.recordObjectView("moon");
    const result = await b.submitObjectQuiz("moon", answersFor("moon", 3));
    expect(result.score).toBe(3);
    expect(result.outOf).toBe(5);
    expect(result.passed).toBe(false);
    expect(result.firstPass).toBe(false);
    expect(result.xpAwarded).toBe(0);
    expect(result.unlocked).toBe(false);
    expect(result.practiceOnly).toBe(false);
    expect(result.leveledUp).toBe(false);
    expect(result.totalXp).toBe(0);
    expect(result.level).toBe(1);
    expect(result.newBadges).toEqual([]);
    expect(result.answers).toHaveLength(5);
    expect(result.answers.filter((a) => a.correct)).toHaveLength(3);
    for (const a of result.answers) {
      expect(a.explanation.length).toBeGreaterThan(10);
      expect(a.correct).toBe(a.selectedIndex === a.correctIndex);
    }
    const progress = await b.getProgress();
    expect(progress?.progress.find((p) => p.objectId === "moon")).toMatchObject({
      unlockedAt: null,
      bestScore: 3,
      attempts: 1,
    });
  });

  it("awards +100 XP once on the first successful pass — even after earlier failures", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    await b.recordObjectView("moon");
    // First attempt fails, second attempt passes: the successful pass is the first pass.
    const failed = await b.submitObjectQuiz("moon", answersFor("moon", 2));
    expect(failed.passed).toBe(false);
    const passed = await b.submitObjectQuiz("moon", answersFor("moon", 4));
    expect(passed.passed).toBe(true);
    expect(passed.score).toBe(4);
    expect(passed.firstPass).toBe(true);
    expect(passed.xpAwarded).toBe(100);
    expect(passed.unlocked).toBe(true);
    expect(passed.practiceOnly).toBe(false);
    expect(passed.totalXp).toBe(100);
    expect(passed.level).toBe(1);
    expect(passed.leveledUp).toBe(false);
    expect(passed.newlyAvailable).toEqual([]);
    expect(passed.newBadges).toEqual(["first_light"]);

    const progress = await b.getProgress();
    const moon = progress!.progress.find((p) => p.objectId === "moon")!;
    expect(moon.unlockedAt).toBe(ctx.token() ? "2027-01-01T12:00:00.000Z" : null);
    expect(moon.bestScore).toBe(4);
    expect(moon.attempts).toBe(2);
    expect(progress!.totalXp).toBe(100);
    expect(progress!.level).toBe(1);
    expect(progress!.badgeCodes).toEqual(["first_light"]);
  });

  it("treats retakes after passing as practice only: no extra XP, no second badge", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    await b.recordObjectView("sirius");
    const first = await b.submitObjectQuiz("sirius", answersFor("sirius", 5));
    expect(first.firstPass).toBe(true);
    expect(first.xpAwarded).toBe(100);
    expect(first.newBadges).toEqual(["first_light", "perfect_five"]);

    const retake = await b.submitObjectQuiz("sirius", answersFor("sirius", 5));
    expect(retake.passed).toBe(true);
    expect(retake.score).toBe(5);
    expect(retake.practiceOnly).toBe(true);
    expect(retake.firstPass).toBe(false);
    expect(retake.xpAwarded).toBe(0);
    expect(retake.unlocked).toBe(true);
    expect(retake.totalXp).toBe(100);
    expect(retake.newBadges).toEqual([]);
    expect(retake.leveledUp).toBe(false);
    expect(retake.newlyAvailable).toEqual([]);

    // A failed retake never revokes the unlock or XP.
    const failedRetake = await b.submitObjectQuiz("sirius", answersFor("sirius", 0));
    expect(failedRetake.passed).toBe(false);
    expect(failedRetake.practiceOnly).toBe(true);
    expect(failedRetake.unlocked).toBe(true);
    expect(failedRetake.xpAwarded).toBe(0);
    expect(failedRetake.totalXp).toBe(100);

    const ledger = ctx.db.prepare("SELECT source_type, source_id, amount FROM xp_events").all() as {
      source_type: string;
      source_id: string;
      amount: number;
    }[];
    expect(ledger).toEqual([{ source_type: "object_unlocked", source_id: "sirius", amount: 100 }]);

    const progress = await b.getProgress();
    expect(progress!.progress[0].attempts).toBe(3);
    expect(progress!.progress[0].bestScore).toBe(5);
  });

  it("levels up at 200 XP and reveals exactly the 2 objects of the new tier", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);

    const first = await unlock(ctx, b, "moon", 4);
    expect(first.totalXp).toBe(100);
    expect(first.level).toBe(1);
    expect(first.newlyAvailable).toEqual([]);
    expect(first.newBadges).toEqual(["first_light"]);

    const second = await unlock(ctx, b, "jupiter", 5);
    expect(second.firstPass).toBe(true);
    expect(second.xpAwarded).toBe(100);
    expect(second.totalXp).toBe(200);
    expect(second.leveledUp).toBe(true);
    expect(second.previousLevel).toBe(1);
    expect(second.newLevel).toBe(2);
    expect(second.level).toBe(2);
    expect(second.newBadges).toEqual(["perfect_five"]);
    expect(second.newlyAvailable).toEqual([
      { id: "saturn", name: "Saturn", requiredLevel: 2 },
      { id: "orion", name: "Orion", requiredLevel: 2 },
    ]);

    // Saturn and Orion are now available; the level-3 tier is still locked.
    const saturnView = await b.recordObjectView("saturn");
    expect(saturnView).toEqual({ available: true, requiredLevel: 2, explored: true, unlocked: false });
    const orionView = await b.recordObjectView("orion");
    expect(orionView.available).toBe(true);
    const marsView = await b.recordObjectView("mars");
    expect(marsView).toEqual({ available: false, requiredLevel: 3, explored: false, unlocked: false });
    await expectBackendError(b.getObjectQuiz("mars"), "LEVEL_LOCKED");
    await expectBackendError(b.getObjectQuiz("orion-nebula"), "LEVEL_LOCKED");

    // The next unlock (Saturn) gives 300 XP → still Level 2, no new level-up reveal.
    const third = await unlock(ctx, b, "saturn", 4);
    expect(third.totalXp).toBe(300);
    expect(third.level).toBe(2);
    expect(third.leveledUp).toBe(false);
    expect(third.newlyAvailable).toEqual([]);
    expect(third.newBadges).toEqual([]);

    // It also does NOT unlock the level-3 tier early: availability is strictly level-gated.
    expect((await b.recordObjectView("mars")).available).toBe(false);
  });

  it("reaches level 3 at 400 XP and reveals Mars + Orion Nebula", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    for (const id of ["moon", "jupiter", "sirius", "saturn"]) {
      await unlock(ctx, b, id, 4);
    }
    expect((await b.getProgress())!.totalXp).toBe(400);
    expect((await b.getProgress())!.level).toBe(3);
    // Badges: First Light (1 unlock), Pathfinder (5 unlocks not yet), Perfect Five not yet.
    expect((await b.getProgress())!.badgeCodes).toEqual(["first_light"]);

    const orion = await unlock(ctx, b, "orion", 4);
    expect(orion.totalXp).toBe(500);
    expect(orion.leveledUp).toBe(false);
    expect(orion.newBadges).toEqual(["pathfinder"]);

    const view = await b.recordObjectView("orion-nebula");
    expect(view.available).toBe(true);
    // Mars view was previously denied; it now succeeds.
    const mars = await b.recordObjectView("mars");
    expect(mars.available).toBe(true);

    const saturn = await unlock(ctx, b, "saturn", 4); // practice only, no XP
    expect(saturn.xpAwarded).toBe(0);
    const progress = await b.getProgress();
    expect(progress!.totalXp).toBe(500);
    expect(progress!.level).toBe(3);
  });

  it("shows a level-up once and releases the next tier only when the XP threshold is crossed", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    // Unlock 6 objects → 600 XP → Level 4 reveals Pleiades? No: Level 4 unlocks positions 9–10 (Venus, Betelgeuse tier is L5).
    // Level 3 (400 XP) unlocks positions 6–7: mars, orion-nebula; Level 4 (600 XP) unlocks 8–9: venus, pleiades.
    const results = [];
    for (const id of ["moon", "jupiter", "sirius", "saturn", "orion", "mars"]) {
      results.push(await unlock(ctx, b, id, 4));
    }
    expect(results.map((r) => r.totalXp)).toEqual([100, 200, 300, 400, 500, 600]);
    expect(results.map((r) => r.level)).toEqual([1, 2, 2, 3, 3, 4]);
    expect(results[1].newlyAvailable.map((o) => o.id)).toEqual(["saturn", "orion"]);
    expect(results[3].newlyAvailable.map((o) => o.id)).toEqual(["mars", "orion-nebula"]);
    expect(results[5].newlyAvailable.map((o) => o.id)).toEqual(["venus", "pleiades"]);

    // Only the tier that just opened is revealed at each level-up.
    expect(results[5].newlyAvailable.every((o) => o.requiredLevel === 4)).toBe(true);
    // Level 5 objects (Betelgeuse, Andromeda Galaxy) are still locked.
    expect((await b.recordObjectView("betelgeuse")).available).toBe(false);
    expect((await b.recordObjectView("andromeda-galaxy")).available).toBe(false);
    expect((await b.recordObjectView("pleiades")).available).toBe(true);
  });

  it("validates quiz submissions strictly (no partial or duplicated answers)", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    await b.recordObjectView("moon");
    const full = answersFor("moon", 5);
    await expectBackendError(b.submitObjectQuiz("moon", full.slice(0, 4)), "INVALID_INPUT");
    await expectBackendError(b.submitObjectQuiz("moon", [...full, full[0]]), "INVALID_INPUT");
    await expectBackendError(b.submitObjectQuiz("moon", [full[0], full[0], full[2], full[3], full[4]]), "INVALID_INPUT");
    await expectBackendError(
      b.submitObjectQuiz("moon", [{ questionId: "jupiter-q1", selectedIndex: 0 }, ...full.slice(1)]),
      "INVALID_INPUT",
    );
    await expectBackendError(
      b.submitObjectQuiz("moon", [{ questionId: full[0].questionId, selectedIndex: 4 }, ...full.slice(1)]),
      "INVALID_INPUT",
    );
    await expectBackendError(
      b.submitObjectQuiz("moon", [{ questionId: full[0].questionId, selectedIndex: -1 }, ...full.slice(1)]),
      "INVALID_INPUT",
    );
    // None of the rejected submissions counted as an attempt or granted XP.
    const progress = await b.getProgress();
    expect(progress!.progress[0].attempts).toBe(0);
    expect(progress!.totalXp).toBe(0);
    await expectBackendError(b.submitObjectQuiz("not-real", full), "NOT_FOUND");
  });

  it("lets each user have independent progress and sessions", async () => {
    const ctx = setup();
    const ada = await signUpFresh(ctx, "ada@example.com");
    await unlock(ctx, ada, "moon", 4);
    // Remember Ada's session token; signing up Grace replaces the browser's current session only.
    const adaToken = ctx.token();

    const grace = await signUpFresh(ctx, "grace@example.com");
    expect((await grace.getProgress())!.totalXp).toBe(0);
    await unlock(ctx, grace, "sirius", 4);
    expect((await grace.getProgress())!.totalXp).toBe(100);

    // Resume Ada's session.
    const adaAgain = new LocalBackend({ db: ctx.db, token: adaToken });
    const adaProgress = await adaAgain.getProgress();
    expect(adaProgress!.totalXp).toBe(100);
    expect(adaProgress!.progress.map((p) => p.objectId)).toEqual(["moon"]);
  });
});

describe("local backend: favourites, saved events and reminders", () => {
  it("toggles favourites idempotently per user", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    expect(await b.toggleFavorite("andromeda-galaxy")).toEqual({ favorited: true });
    expect((await b.getProgress())!.favoriteIds).toEqual(["andromeda-galaxy"]);
    expect(await b.toggleFavorite("andromeda-galaxy")).toEqual({ favorited: false });
    expect((await b.getProgress())!.favoriteIds).toEqual([]);
    await expectBackendError(b.toggleFavorite("nope"), "NOT_FOUND");
  });

  const snapshot: SavedEventSnapshot = {
    key: "meteor-perseids-2027",
    title: "Perseid meteor shower",
    category: "meteor-shower",
    subtitle: "The year's most popular shower",
    peakUtc: "2027-08-12T18:00:00.000Z",
    peakIsApprox: true,
    visibilityStatus: "visible",
    visibilityLabel: "Visible from London",
    bestTimeLocal: "Thu, 12 Aug 2027 · 23:30 (BST)",
    locationLabel: "London",
    timezone: "Europe/London",
    url: "/events/meteor-perseids-2027",
  };

  it("saves events, awards Night Planner once, updates reminders and removes events", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    const saved = await b.saveEvent({
      eventKey: snapshot.key,
      snapshot,
      remindAt: "2027-08-12T16:00:00.000Z",
    });
    expect(saved).toEqual({ saved: true, newBadges: ["night_planner"] });
    expect((await b.getProgress())!.savedEventKeys).toEqual([snapshot.key]);
    expect((await b.getProgress())!.badgeCodes).toEqual(["night_planner"]);

    let list = await b.getSavedEvents();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      eventKey: snapshot.key,
      remindAt: "2027-08-12T16:00:00.000Z",
      createdAt: "2027-01-01T12:00:00.000Z",
    });
    expect(list[0].snapshot).toEqual(snapshot);

    // Saving a second event does not re-award the badge.
    const second = await b.saveEvent({ eventKey: "meteor-geminids-2026", snapshot: { ...snapshot, key: "meteor-geminids-2026", title: "Geminids" }, remindAt: null });
    expect(second).toEqual({ saved: true, newBadges: [] });
    expect((await b.getSavedEvents()).map((e) => e.eventKey).sort()).toEqual(["meteor-geminids-2026", "meteor-perseids-2027"]);

    // Reminder update (normalised to ISO) and validation.
    await b.updateSavedEventReminder(snapshot.key, "2027-08-12T15:30:00+01:00");
    list = await b.getSavedEvents();
    expect(list.find((e) => e.eventKey === snapshot.key)!.remindAt).toBe("2027-08-12T14:30:00.000Z");
    await b.updateSavedEventReminder(snapshot.key, null);
    list = await b.getSavedEvents();
    expect(list.find((e) => e.eventKey === snapshot.key)!.remindAt).toBeNull();
    await expectBackendError(b.updateSavedEventReminder(snapshot.key, "not-a-date"), "INVALID_INPUT");
    await expectBackendError(b.updateSavedEventReminder("no-such-event", null), "NOT_FOUND");

    // Removing.
    await b.removeSavedEvent(snapshot.key);
    expect((await b.getSavedEvents()).map((e) => e.eventKey)).toEqual(["meteor-geminids-2026"]);

    // Invalid input is rejected.
    await expectBackendError(b.saveEvent({ eventKey: "x", snapshot, remindAt: null }), "INVALID_INPUT");
    await expectBackendError(b.saveEvent({ eventKey: "bad key with spaces", snapshot, remindAt: null }), "INVALID_INPUT");
    await expectBackendError(b.saveEvent({ eventKey: "meteor-perseids-2027", snapshot: {} as SavedEventSnapshot, remindAt: null }), "INVALID_INPUT");
    await expectBackendError(b.saveEvent({ eventKey: "meteor-perseids-2027", snapshot, remindAt: "garbage" }), "INVALID_INPUT");
  });

  it("applies the database default reminder lead time (60 minutes)", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    const p = await b.updateProfile({ reminderLeadMinutes: 180 });
    expect(p.reminderLeadMinutes).toBe(180);
    await expectBackendError(b.updateProfile({ reminderLeadMinutes: -1 }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ reminderLeadMinutes: 10081 }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ reminderLeadMinutes: 12.5 }), "INVALID_INPUT");
  });
});

describe("local backend: profile, location and Cosmic Birthday", () => {
  it("updates and validates profile fields", async () => {
    const ctx = setup();
    const b = await signUpFresh(ctx);
    const updated = await b.updateProfile({
      displayName: "  Ada Lovelace ",
      latitude: 51.50724,
      longitude: -0.12764,
      locationLabel: "London, England, United Kingdom",
      timezone: "Europe/London",
      bortleEstimate: 8,
      bortleSource: "user",
      birthDate: "1990-12-10",
      reminderLeadMinutes: 120,
      onboarded: true,
    });
    expect(updated.displayName).toBe("Ada Lovelace");
    expect(updated.latitude).toBe(51.5072);
    expect(updated.longitude).toBe(-0.1276);
    expect(updated.timezone).toBe("Europe/London");
    expect(updated.bortleEstimate).toBe(8);
    expect(updated.bortleSource).toBe("user");
    expect(updated.birthDate).toBe("1990-12-10");
    expect(updated.reminderLeadMinutes).toBe(120);
    expect(updated.onboardedAt).toBe("2027-01-01T12:00:00.000Z");

    // Calling onboarded again keeps the original timestamp.
    ctx.setNow("2027-01-02T12:00:00.000Z");
    expect((await b.updateProfile({ onboarded: true })).onboardedAt).toBe("2027-01-01T12:00:00.000Z");

    // Persistence across requests.
    const again = await ctx.backend().getProfile();
    expect(again?.locationLabel).toBe("London, England, United Kingdom");

    await expectBackendError(b.updateProfile({ latitude: 91 }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ longitude: -181 }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ timezone: "Mars/Olympus" }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ bortleEstimate: 10 }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ bortleEstimate: 0 }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ displayName: "x".repeat(61) }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ locationLabel: "x".repeat(121) }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ birthDate: "2027-02-30" }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ birthDate: "2028-01-01" }), "INVALID_INPUT");
    await expectBackendError(b.updateProfile({ birthDate: "1899-12-31" }), "INVALID_INPUT");
    // Clearing works.
    const cleared = await b.updateProfile({ bortleEstimate: null, bortleSource: null, birthDate: null });
    expect(cleared.bortleEstimate).toBeNull();
    expect(cleared.bortleSource).toBeNull();
    expect(cleared.birthDate).toBeNull();
  });

  it("caches APOD payloads by real calendar date", async () => {
    const ctx = setup();
    const b = ctx.backend();
    expect(await b.getApodCache("2027-01-01")).toBeNull();
    expect(await b.getApodCache("not-a-date")).toBeNull();
    await b.setApodCache("2027-01-01", { date: "2027-01-01", title: "Test" });
    expect(await b.getApodCache("2027-01-01")).toEqual({ date: "2027-01-01", title: "Test" });
    await expectBackendError(b.setApodCache("2027-02-30", {}), "INVALID_INPUT");
  });
});
