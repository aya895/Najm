// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { QuizPayload, QuizSubmitResult } from "@/lib/backend/types";

const mocks = vi.hoisted(() => ({
  startQuizAction: vi.fn(),
  submitQuizAction: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh, push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}));

vi.mock("@/features/quiz/actions", () => ({
  startQuizAction: mocks.startQuizAction,
  submitQuizAction: mocks.submitQuizAction,
}));

import { QuizFlow } from "@/features/quiz/components/quiz-flow";

const PAYLOAD: QuizPayload = {
  objectId: "moon",
  rulesNotice:
    "This quiz has 5 questions. Score 4/5 or higher to pass. Only your first pass unlocks this object and awards +100 XP — if you pass on this first quiz, that first quiz is your first pass. Retakes after passing are practice only and give no additional XP.",
  questions: Array.from({ length: 5 }, (_, index) => ({
    id: `moon-q${index + 1}`,
    prompt: `Moon question ${index + 1}?`,
    options: ["Option A", "Option B", "Option C", "Option D"],
    originalIndexes: [0, 1, 2, 3],
    difficulty: "easy" as const,
  })),
};

function makeResult(overrides: Partial<QuizSubmitResult> = {}): QuizSubmitResult {
  const passed = overrides.passed ?? true;
  const score = overrides.score ?? (passed ? 5 : 2);
  return {
    objectId: "moon",
    score,
    outOf: 5,
    passed,
    answers: PAYLOAD.questions.map((question, index) => ({
      questionId: question.id,
      prompt: question.prompt,
      options: question.options,
      correctIndex: 0,
      selectedIndex: index < score ? 0 : 1,
      correct: index < score,
      explanation: `Explanation ${index + 1}.`,
    })),
    unlocked: passed,
    firstPass: passed,
    xpAwarded: passed ? 100 : 0,
    leveledUp: false,
    previousLevel: 1,
    newLevel: 1,
    newlyAvailable: [],
    newBadges: passed ? ["first_light"] : [],
    totalXp: passed ? 100 : 0,
    level: 1,
    practiceOnly: false,
    ...overrides,
  };
}

async function answerAll(answerIndex = 0) {
  for (let questionNumber = 1; questionNumber <= 5; questionNumber++) {
    const form = await screen.findByTestId("quiz-question");
    await waitFor(() => expect(form).toHaveAttribute("data-question-number", String(questionNumber)));
    const radios = form.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    fireEvent.click(radios[answerIndex]);
    await waitFor(() => expect(radios[answerIndex].checked).toBe(true));
    fireEvent.click(within(form).getByTestId("quiz-next-button"));
  }
}

async function openAndAcknowledge() {
  fireEvent.click(screen.getByTestId("quiz-open-button"));
  const dialog = await screen.findByTestId("quiz-dialog");
  await within(dialog).findByTestId("quiz-intro");
  fireEvent.click(within(dialog).getByTestId("quiz-ack-button"));
  return dialog;
}

describe("QuizFlow", () => {
  beforeEach(() => {
    mocks.startQuizAction.mockReset();
    mocks.submitQuizAction.mockReset();
    mocks.refresh.mockReset();
    mocks.startQuizAction.mockResolvedValue({ ok: true, quiz: PAYLOAD });
  });

  it("shows the first-pass notice and never fetches or renders Q1 until the visitor acknowledges", async () => {
    render(<QuizFlow objectId="moon" objectName="Moon" signedIn status="available" />);

    fireEvent.click(screen.getByTestId("quiz-open-button"));
    const dialog = await screen.findByTestId("quiz-dialog");

    expect(within(dialog).getByTestId("quiz-intro")).toBeInTheDocument();
    const notice = within(dialog).getByTestId("quiz-first-pass-notice");
    expect(notice).toHaveTextContent("This quiz has 5 questions. Score 4/5 or higher to pass.");
    expect(notice).toHaveTextContent("Retakes after passing are practice only and give no additional XP.");
    expect(within(dialog).getByTestId("quiz-ack-button")).toHaveTextContent("I understand — Start quiz");
    expect(within(dialog).queryByTestId("quiz-question")).not.toBeInTheDocument();
    expect(mocks.startQuizAction).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByTestId("quiz-ack-button"));
    await screen.findByTestId("quiz-question");
    expect(mocks.startQuizAction).toHaveBeenCalledTimes(1);
    expect(mocks.startQuizAction).toHaveBeenCalledWith("moon");
  });

  it("submits the original option indexes, shows a first-pass result, XP, badges and review explanations", async () => {
    mocks.submitQuizAction.mockResolvedValue({
      ok: true,
      result: makeResult({ score: 5, newBadges: ["first_light", "perfect_five"] }),
    });
    render(<QuizFlow objectId="moon" objectName="Moon" signedIn status="available" />);
    await openAndAcknowledge();
    await answerAll(0);

    const resultScreen = await screen.findByTestId("quiz-result");
    expect(resultScreen).toHaveAttribute("data-passed", "true");
    expect(within(resultScreen).getByTestId("quiz-xp")).toHaveTextContent("+100 XP earned — first pass!");
    expect(within(resultScreen).getByTestId("quiz-xp")).toHaveTextContent("100 XP total");
    expect(within(resultScreen).queryByTestId("quiz-levelup")).not.toBeInTheDocument();
    expect(within(resultScreen).getByTestId("quiz-new-badges")).toHaveTextContent("First Light");
    expect(within(resultScreen).getByTestId("quiz-new-badges")).toHaveTextContent("Perfect Five");
    expect(within(resultScreen).getAllByTestId("quiz-review-item")).toHaveLength(5);
    expect(within(resultScreen).getAllByTestId("quiz-review-item")[0]).toHaveTextContent("Explanation 1.");
    expect(mocks.submitQuizAction).toHaveBeenCalledTimes(1);
    const [objectId, answers] = mocks.submitQuizAction.mock.calls[0];
    expect(objectId).toBe("moon");
    expect(answers).toEqual(PAYLOAD.questions.map((question) => ({ questionId: question.id, selectedIndex: 0 })));
    expect(mocks.refresh).toHaveBeenCalled();

    fireEvent.click(within(resultScreen).getByTestId("quiz-done-button"));
    await waitFor(() => expect(screen.queryByTestId("quiz-dialog")).not.toBeInTheDocument());
  });

  it("shows the level-up panel with the 2 newly available objects when 200 XP reaches Level 2", async () => {
    mocks.submitQuizAction.mockResolvedValue({
      ok: true,
      result: makeResult({
        score: 4,
        leveledUp: true,
        previousLevel: 1,
        newLevel: 2,
        level: 2,
        totalXp: 200,
        newlyAvailable: [
          { id: "saturn", name: "Saturn", requiredLevel: 2 },
          { id: "orion", name: "Orion", requiredLevel: 2 },
        ],
      }),
    });
    render(<QuizFlow objectId="moon" objectName="Moon" signedIn status="available" />);
    await openAndAcknowledge();
    await answerAll(0);

    const levelUp = await screen.findByTestId("quiz-levelup");
    expect(levelUp).toHaveTextContent("Level 1 → Level 2");
    const items = within(levelUp).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Saturn");
    expect(items[1]).toHaveTextContent("Orion");
    expect(within(levelUp).getByRole("link", { name: /Saturn/ })).toHaveAttribute("href", "/catalog/saturn");
    expect(within(levelUp).getByRole("link", { name: /Orion/ })).toHaveAttribute("href", "/catalog/orion");
  });

  it("shows a failed attempt with no XP and a Retry button that returns to the intro", async () => {
    mocks.submitQuizAction.mockResolvedValue({ ok: true, result: makeResult({ passed: false, score: 2 }) });
    render(<QuizFlow objectId="moon" objectName="Moon" signedIn status="available" />);
    await openAndAcknowledge();
    await answerAll(0);

    const resultScreen = await screen.findByTestId("quiz-result");
    expect(resultScreen).toHaveAttribute("data-passed", "false");
    expect(resultScreen).toHaveTextContent("Not passed yet");
    expect(within(resultScreen).getByTestId("quiz-xp")).toHaveTextContent(
      "No XP yet — pass with 4/5 or better to earn +100 XP",
    );
    expect(within(resultScreen).getByTestId("quiz-xp")).toHaveTextContent("0 XP total");
    expect(within(resultScreen).queryByTestId("quiz-levelup")).not.toBeInTheDocument();

    fireEvent.click(within(resultScreen).getByRole("button", { name: /Retry quiz/ }));
    await waitFor(() => expect(screen.getByTestId("quiz-intro")).toBeInTheDocument());
    expect(screen.queryByTestId("quiz-result")).not.toBeInTheDocument();
    expect(screen.queryByTestId("quiz-question")).not.toBeInTheDocument();
    // Retrying resets the flow: a new attempt must still be acknowledged before Q1 appears.
    expect(mocks.startQuizAction).toHaveBeenCalledTimes(1);
  });

  it("treats a retake after passing as practice only with no additional XP and no level-up", async () => {
    mocks.submitQuizAction.mockResolvedValue({
      ok: true,
      result: makeResult({
        score: 5,
        firstPass: false,
        xpAwarded: 0,
        totalXp: 100,
        practiceOnly: true,
      }),
    });
    render(<QuizFlow objectId="moon" objectName="Moon" signedIn status="unlocked" />);
    expect(screen.getByTestId("quiz-open-button")).toHaveTextContent("Review quiz");
    await openAndAcknowledge();
    await answerAll(0);

    const resultScreen = await screen.findByTestId("quiz-result");
    expect(resultScreen).toHaveTextContent("Practice run passed");
    expect(within(resultScreen).getByTestId("quiz-xp")).toHaveTextContent("Practice only — no additional XP");
    expect(within(resultScreen).getByTestId("quiz-xp")).toHaveTextContent("100 XP total");
    expect(within(resultScreen).queryByTestId("quiz-levelup")).not.toBeInTheDocument();
    expect(within(resultScreen).queryByRole("button", { name: /Retry quiz/ })).not.toBeInTheDocument();
  });

  it("asks guests to sign in instead of opening the quiz", async () => {
    render(<QuizFlow objectId="moon" objectName="Moon" signedIn={false} status="available" />);
    fireEvent.click(screen.getByTestId("quiz-open-button"));
    const guestDialog = await screen.findByTestId("quiz-guest-dialog");
    expect(guestDialog).toHaveTextContent("Sign in to take this challenge");
    expect(within(guestDialog).getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fcatalog%2Fmoon",
    );
    expect(mocks.startQuizAction).not.toHaveBeenCalled();
  });
});
