"use client";

import StrideLogo from "../../components/brand/StrideLogo";

import { useEffect, useState } from "react";

const questions = [
  {
    question: "Why does a blockchain need a consensus mechanism?",
    options: [
      "To give one company control of the network",
      "To help participants agree on valid transactions",
      "To create a centralized database",
      "To store users' passwords",
    ],
    answer: 1,
    concept: "Blockchain Consensus",
  },
  {
    question: "What is the main goal of Proof of Work?",
    options: [
      "To make transactions completely private",
      "To allow anyone to change the blockchain",
      "To use computational work to help secure the network",
      "To eliminate all blockchain validators",
    ],
    answer: 2,
    concept: "Proof of Work",
  },
  {
    question: "What does a validator do in a Proof of Stake network?",
    options: [
      "Checks transactions and helps maintain network consensus",
      "Creates users' private keys",
      "Controls the entire blockchain",
      "Deletes old transactions",
    ],
    answer: 0,
    concept: "Validators",
  },
  {
    question: "What is used in Proof of Stake to participate in network validation?",
    options: [
      "Mining hardware",
      "A centralized server",
      "Staked assets",
      "A traditional bank account",
    ],
    answer: 2,
    concept: "Proof of Stake",
  },
  {
    question: "What happens when network participants reach consensus?",
    options: [
      "The blockchain can agree on the valid state of its ledger",
      "The blockchain becomes centralized",
      "All previous transactions are deleted",
      "Only one computer keeps the ledger",
    ],
    answer: 0,
    concept: "Blockchain Consensus",
  },
];

export default function QuizPage() {
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("stride_profile");

      if (stored) {
        const parsed = JSON.parse(stored);

        if (parsed?.id) {
          setUserId(parsed.id);
        }
      }
    } catch {
      // Ignore invalid profile data.
    }
  }, []);

  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  const question = questions[current];

  function chooseAnswer(index: number) {
    if (selected !== null) return;
    setSelected(index);
  }

  function nextQuestion() {
    if (selected === null) return;

    const newAnswers = [...answers, selected];
    setAnswers(newAnswers);

    if (current === questions.length - 1) {
      setFinished(true);
      return;
    }

    setCurrent(current + 1);
    setSelected(null);
  }

  if (finished) {
    return <Results answers={answers} userId={userId} />;
  }

  return (
    <main className="min-h-screen bg-[#08090d] text-zinc-100">
      <div className="mx-auto max-w-3xl px-5 py-8">
        {/* Header */}
        <header className="sticky top-4 z-40 mb-8 flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-[#0d1119]/90 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-5">
          <a
            href="/"
            className="text-sm font-medium text-zinc-400 hover:text-zinc-100"
          >
            ← Dashboard
          </a>

          <div className="flex items-center gap-3">
            <StrideLogo width={120} />
            <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              Quiz
            </span>
          </div>
        </header>

        {/* Progress */}
        <div className="mb-10">
          <div className="mb-2 flex justify-between text-sm text-zinc-500">
            <span>
              Question {current + 1} of {questions.length}
            </span>

            <span>
              {Math.round((current / questions.length) * 100)}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-cyan-500 transition-all"
              style={{
                width: `${((current + 1) / questions.length) * 100}%`,
              }}
            />
          </div>
        </div>

        {/* Question */}
        <section>
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-400">
            Test your understanding
          </p>

          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            {question.question}
          </h1>

          <div className="mt-8 space-y-3">
            {question.options.map((option, index) => {
              const isSelected = selected === index;
              const isCorrect =
                selected !== null && index === question.answer;
              const isWrong = isSelected && index !== question.answer;

              return (
                <button
                  key={option}
                  onClick={() => chooseAnswer(index)}
                  className={`w-full rounded-2xl border p-5 text-left transition ${
                    isCorrect
                      ? "border-green-500 bg-green-500/10"
                      : isWrong
                        ? "border-red-500 bg-red-500/10"
                        : isSelected
                          ? "border-cyan-500 bg-cyan-500/10"
                          : "border-zinc-800 bg-zinc-900 hover:border-cyan-500"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold">
                      {String.fromCharCode(65 + index)}
                    </span>

                    <span className="leading-6 text-zinc-200">
                      {option}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Feedback */}
          {selected !== null && (
            <div
              className={`mt-6 rounded-2xl border p-5 ${
                selected === question.answer
                  ? "border-green-500/20 bg-green-500/10"
                  : "border-red-500/20 bg-red-500/10"
              }`}
            >
              <p className="font-semibold">
                {selected === question.answer
                  ? "✓ Correct"
                  : "✗ Not quite"}
              </p>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {selected === question.answer
                  ? "Great job. You understand this concept."
                  : `This question tests your understanding of ${question.concept}. We'll keep track of this so STRIDE can personalize your next lesson.`}
              </p>
            </div>
          )}

          {/* Next */}
          <button
            onClick={nextQuestion}
            disabled={selected === null}
            className="mt-6 w-full rounded-xl bg-white px-5 py-4 font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {current === questions.length - 1
              ? "Finish Quiz"
              : "Next Question →"}
          </button>
        </section>
      </div>
    </main>
  );
}

const QUIZ_CATEGORY = "Blockchain";
const QUIZ_TOPIC = "Proof of Stake";
const QUIZ_LESSON_ID = "quiz:blockchain-fundamentals";

function Results({
  answers,
  userId,
}: {
  answers: number[];
  userId: string | null;
}) {
  const score = answers.reduce(
    (total, answer, index) =>
      total + (answer === questions[index].answer ? 1 : 0),
    0,
  );

  const percentage = Math.round((score / questions.length) * 100);

  const conceptResults = questions.reduce(
    (result, question, index) => {
      const concept = question.concept;

      if (!result[concept]) {
        result[concept] = {
          correct: 0,
          total: 0,
        };
      }

      result[concept].total += 1;

      if (answers[index] === question.answer) {
        result[concept].correct += 1;
      }

      return result;
    },
    {} as Record<string, { correct: number; total: number }>,
  );

  const weakConcepts = Object.entries(conceptResults)
    .filter(([, value]) => value.correct / value.total < 0.5)
    .map(([concept]) => concept);

  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");

  useEffect(() => {
    if (!userId || saveState !== "idle") return;

    async function saveResults() {
      setSaveState("saving");

      try {
        const weakConcept = weakConcepts[0] ?? "";

        await Promise.all([
          fetch("/api/progress", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId,
              category: QUIZ_CATEGORY,
              topic: QUIZ_TOPIC,
              progress: percentage,
              score: percentage,
              weakConcept,
              lastLessonId: QUIZ_LESSON_ID,
            }),
          }),
          fetch("/api/learning-history", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId,
              category: QUIZ_CATEGORY,
              topic: QUIZ_TOPIC,
              difficulty: "beginner",
              score: percentage,
              weakConcept,
              strength:
                weakConcepts.length === 0
                  ? "Strong grasp of blockchain consensus fundamentals."
                  : "",
              lessonTitle: "Blockchain Fundamentals Quiz",
              lessonId: QUIZ_LESSON_ID,
            }),
          }),
        ]);

        // Join is idempotent server-side (ON CONFLICT DO UPDATE), so it's
        // safe to call every time before recording activity.
        await fetch("/api/challenge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, action: "join" }),
        });

        await fetch("/api/challenge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            action: "activity",
            type: "quiz_passed",
            score: percentage,
            metadata: { activityId: QUIZ_LESSON_ID },
          }),
        });

        setSaveState("saved");
      } catch (error) {
        console.error("Quiz save error:", error);
        setSaveState("error");
      }
    }

    saveResults();
  }, [userId, saveState, percentage, weakConcepts]);

  return (
    <main className="min-h-screen bg-[#08090d] text-zinc-100">
      <div className="mx-auto max-w-3xl px-5 py-10">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-cyan-400">
            Quiz Complete
          </p>

          <h1 className="mt-3 text-4xl font-bold">
            Your Learning Analysis
          </h1>

          <div className="mx-auto mt-8 flex h-32 w-32 items-center justify-center rounded-full border-8 border-cyan-500">
            <div>
              <p className="text-3xl font-bold">{percentage}%</p>
              <p className="text-xs text-zinc-500">Score</p>
            </div>
          </div>
        </div>

        {/* AI Analysis */}
        <section className="mt-10 rounded-2xl border border-cyan-500/20 bg-cyan-950/30 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-600">
              ✦
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                AI Learning Analysis
              </p>

              <h2 className="font-semibold">
                Here&apos;s what we learned about you
              </h2>
            </div>
          </div>

          {weakConcepts.length > 0 ? (
            <>
              <p className="mt-5 leading-7 text-zinc-300">
                Your answers suggest that you need more practice with:
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {weakConcepts.map((concept) => (
                  <span
                    key={concept}
                    className="rounded-full bg-cyan-500/20 px-3 py-2 text-sm text-cyan-200"
                  >
                    {concept}
                  </span>
                ))}
              </div>

              <p className="mt-5 leading-7 text-zinc-300">
                STRIDE can use these results to build a lesson focused
                specifically on your weak areas.
              </p>
            </>
          ) : (
            <p className="mt-5 leading-7 text-zinc-300">
              Excellent work. You demonstrated strong understanding across
              the concepts in this lesson.
            </p>
          )}
        </section>

        {/* Concept scores */}
        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="text-xl font-bold">Concept performance</h2>

          <div className="mt-6 space-y-5">
            {Object.entries(conceptResults).map(([concept, result]) => {
              const percent = Math.round(
                (result.correct / result.total) * 100,
              );

              return (
                <div key={concept}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span>{concept}</span>
                    <span className="text-zinc-400">
                      {percent}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-cyan-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Save status */}
        {userId ? (
          <p className="mt-6 text-center text-xs text-zinc-500">
            {saveState === "saving" && "Saving your results…"}
            {saveState === "saved" &&
              "Saved. This counts toward your progress and this month's challenge."}
            {saveState === "error" &&
              "Couldn't save your results. Check your connection and try again."}
          </p>
        ) : (
          <p className="mt-6 text-center text-xs text-amber-300/80">
            Create a profile to save this result to your progress and the
            monthly challenge.
          </p>
        )}

        {/* Next lesson */}
        <section className="mt-4">
          <a
            href="/personalized"
            className="block w-full rounded-xl bg-white px-5 py-4 text-center font-semibold text-zinc-950 transition hover:bg-zinc-200"
          >
            Build My Next Lesson →
          </a>
        </section>

        <a
          href="/"
          className="mt-6 block text-center text-sm text-zinc-500 hover:text-zinc-100"
        >
          Return to Dashboard
        </a>

      </div>
    </main>
  );
}
