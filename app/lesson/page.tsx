"use client";

import StrideLogo from "../../components/brand/StrideLogo";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

// Used only when the page is opened without a topic in the URL (e.g. a
// stale bookmark), so the lesson generator still has something to work
// with instead of failing outright.
const DEFAULT_CATEGORY = "Artificial Intelligence";
const DEFAULT_TOPIC = "Neural Networks";

type Question = {
  id: string;
  type: "multiple_choice" | "written";
  question: string;
  options?: string[];
  correctAnswer?: number;
  explanation?: string;
  expectedConcept?: string;
};

type Lesson = {
  id?: string;
  title: string;
  category: string;
  topic: string;
  difficulty: string;
  introduction: string;
  analogy: string;
  sections: {
    heading: string;
    content: string;
  }[];
  keyPoints: string[];
  questions: Question[];
};

type Evaluation = {
  correct: boolean;
  score: number;
  feedback: string;
  weakConcept: string;
  strength: string;
};

export default function LessonPage() {
  return (
    <Suspense fallback={<LessonLoadingFallback />}>
      <LessonPageInner />
    </Suspense>
  );
}

function LessonLoadingFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#08090d] text-white">
      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-zinc-800 border-t-cyan-400" />
    </main>
  );
}

function LessonPageInner() {
  const searchParams = useSearchParams();
  const category = searchParams.get("category")?.trim() || DEFAULT_CATEGORY;
  const topic = searchParams.get("topic")?.trim() || DEFAULT_TOPIC;

  const generationStartedRef = useRef(false);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState(
    "Building your lesson…",
  );
  const [error, setError] = useState("");

  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});

  const [evaluations, setEvaluations] = useState<
    Record<string, Evaluation>
  >({});

  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [evaluating, setEvaluating] = useState(false);

  useEffect(() => {
    if (generationStartedRef.current) return;

    generationStartedRef.current = true;
    generateLesson();
  }, []);

  async function generateLesson() {
    // The free AI tier can take a while to respond. Keep the person
    // informed instead of showing a spinner that looks frozen.
    const messageTimers = [
      setTimeout(
        () =>
          setLoadingMessage(
            "Still working. Free-tier AI can take up to 30 seconds…",
          ),
        6000,
      ),
      setTimeout(
        () => setLoadingMessage("Almost there…"),
        20000,
      ),
    ];

    try {
      setLoading(true);
      setLoadingMessage("Building your lesson…");
      setError("");

      const stored = localStorage.getItem("stride_profile");

      let userId = "";

      if (stored) {
        try {
          const profile = JSON.parse(stored);
          userId = profile.id || "";
        } catch {
          // Ignore invalid profile data.
        }
      }

      // Pull this learner's real history for THIS topic so the lesson is
      // actually adaptive, instead of always sending a hardcoded
      // score/weak concept regardless of who's learning what.
      let score = 0;
      let weakConcept = "";
      let previousLessons: string[] = [];

      if (userId) {
        try {
          const [progressRes, historyRes] = await Promise.all([
            fetch(
              `/api/progress?userId=${encodeURIComponent(userId)}`,
            ),
            fetch(
              `/api/learning-history?userId=${encodeURIComponent(userId)}`,
            ),
          ]);

          if (progressRes.ok) {
            const progressData = await progressRes.json();
            const record = Array.isArray(progressData.progress)
              ? progressData.progress.find(
                  (item: { category?: string }) =>
                    (item.category ?? "").toLowerCase() ===
                    category.toLowerCase(),
                )
              : null;

            if (record) {
              score = Number(record.score ?? 0) || 0;
              weakConcept = String(record.weakConcept ?? "");
            }
          }

          if (historyRes.ok) {
            const historyData = await historyRes.json();
            const rows = Array.isArray(historyData.history)
              ? historyData.history
              : [];

            previousLessons = rows
              .filter(
                (item: { topic?: string }) =>
                  (item.topic ?? "").toLowerCase() === topic.toLowerCase(),
              )
              .slice(0, 5)
              .map((item: { lessonTitle?: string }) => item.lessonTitle)
              .filter(Boolean);
          }
        } catch (contextError) {
          // Non-fatal — generation can proceed as a first lesson.
          console.error("Unable to load learner context:", contextError);
        }
      }

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          category,
          topic,
          difficulty: "beginner",
          score,
          weakConcept,
          previousLessons,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to generate lesson.",
        );
      }

      if (!data.lesson) {
        throw new Error("The AI did not return a lesson.");
      }

      setLesson(data.lesson);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate lesson.",
      );
    } finally {
      messageTimers.forEach(clearTimeout);
      setLoading(false);
    }
  }

  async function evaluateWrittenAnswer(
    question: Question,
  ): Promise<Evaluation | null> {
    const answer = String(
      answers[question.id] ?? "",
    ).trim();

    if (!answer || !question.expectedConcept) {
      return null;
    }

    try {
      setEvaluating(true);

      const response = await fetch("/api/evaluate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: question.question,
          answer,
          expectedConcept: question.expectedConcept,
          category: lesson?.category,
          topic: lesson?.topic,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.evaluation) {
        throw new Error(
          data.error || "Unable to evaluate answer.",
        );
      }

      return data.evaluation as Evaluation;
    } catch (err) {
      console.error("AI evaluation error:", err);
      return null;
    } finally {
      setEvaluating(false);
    }
  }

  function selectAnswer(
    questionId: string,
    answer: number | string,
  ) {
    if (submitted) return;

    setAnswers((current) => ({
      ...current,
      [questionId]: answer,
    }));
  }

  async function finishLesson() {
    if (!lesson) return;

    setSaving(true);

    let totalScore = 0;
    const totalQuestions = lesson.questions.length;

    const nextEvaluations: Record<string, Evaluation> = {};

    for (const question of lesson.questions) {
      if (question.type === "multiple_choice") {
        const selected = answers[question.id];

        if (
          typeof selected === "number" &&
          selected === question.correctAnswer
        ) {
          totalScore += 100;
        }

        continue;
      }

      if (question.type === "written") {
        const evaluation = await evaluateWrittenAnswer(question);

        if (evaluation) {
          nextEvaluations[question.id] = evaluation;
          totalScore += evaluation.score;
        }
      }
    }

    setEvaluations(nextEvaluations);

    const finalScore =
      totalQuestions > 0
        ? Math.round(totalScore / totalQuestions)
        : 0;

    setScore(finalScore);
    setSubmitted(true);

await saveProgress(finalScore, nextEvaluations);
    setSaving(false);
  }

  async function saveProgress(
    finalScore: number,
    nextEvaluations: Record<string, Evaluation>,
  ) {
    try {
      setSaving(true);

      const stored = localStorage.getItem("stride_profile");

      if (!stored) {
        console.warn("No profile found. Progress cannot be linked.");
        return;
      }

      const profile = JSON.parse(stored);

      if (!profile.id) {
        console.warn("Profile has no ID.");
        return;
      }

      const lessonId = lesson?.id ?? null;

      console.log("Saving lesson:", {
        lessonId,
        title: lesson?.title,
        topic: lesson?.topic,
      });

      const writtenEvaluation =
        Object.values(nextEvaluations)[0];

      const weakConcept =
        writtenEvaluation?.weakConcept || "";

      const strength =
        writtenEvaluation?.strength || "";

      const progressResponse = await fetch("/api/progress", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: profile.id,
          topic: lesson?.topic ?? "Unknown",
          category: lesson?.category ?? "Unknown",
          progress: finalScore,
          score: finalScore,
          weakConcept,
          lastLessonId: lessonId,
        }),
      });

      if (!progressResponse.ok) {
        console.error(
          "Progress API returned:",
          await progressResponse.text(),
        );
      }

      const historyResponse = await fetch(
        "/api/learning-history",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: profile.id,
            category: lesson?.category ?? "Unknown",
            topic: lesson?.topic ?? "Unknown",
            difficulty: lesson?.difficulty ?? "beginner",
            score: finalScore,
            weakConcept,
            strength,
            lessonTitle: lesson?.title ?? "",
            lessonId: lessonId ?? "",
          }),
        },
      );

      if (!historyResponse.ok) {
        console.error(
          "Learning history API returned:",
          await historyResponse.text(),
        );
      }

      if (
        progressResponse.ok &&
        historyResponse.ok
      ) {
        const challengeResponse = await fetch("/api/challenge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: profile.id,
          action: "activity",
          type: "lesson_completed",
          metadata: {
            activityId: `lesson:${lessonId ?? "unknown"}`,
            lessonId: lessonId ?? "",
            topic: lesson?.topic ?? "Unknown",
          },
        }),
      });

      if (!challengeResponse.ok) {
        console.error(
          "Challenge API returned:",
          await challengeResponse.text(),
        );
      } else {
        console.log(
          "Challenge activity recorded:",
          await challengeResponse.json().catch(() => null),
        );
      }

      setSaved(true);
      }
    } catch (err) {
      console.error(
        "Progress/history save error:",
        err,
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090d] px-5 text-white">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-zinc-800 border-t-cyan-400" />

          <p className="mt-5 text-sm text-zinc-500">
            {loadingMessage}
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090d] px-5 text-white">
        <div className="w-full max-w-md rounded-3xl border border-red-500/20 bg-white/[0.03] p-7 text-center">
          <h1 className="text-xl font-bold">
            We couldn't create your lesson
          </h1>

          <p className="mt-3 text-sm leading-6 text-zinc-500">
            {error}
          </p>

          <button
            type="button"
            onClick={generateLesson}
            className="mt-6 w-full rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-black transition hover:bg-cyan-300"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!lesson || !lesson.questions?.length) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090d] px-5 text-white">
        <p className="text-zinc-500">
          No lesson content was returned.
        </p>
      </main>
    );
  }

  const question = lesson.questions[questionIndex];

  const isLastQuestion =
    questionIndex === lesson.questions.length - 1;

  const currentAnswer = answers[question.id];

  const currentEvaluation =
    evaluations[question.id];

  return (
    <main className="min-h-screen bg-[#08090d] text-white">
      <div className="mx-auto max-w-3xl px-5 pb-24 pt-6 sm:px-8">

        <header className="sticky top-4 z-40 flex items-center justify-between gap-4 rounded-2xl border border-zinc-800/80 bg-[#0d1119]/90 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-5">
          <a
            href="/"
            className="shrink-0 text-sm text-zinc-500 transition hover:text-white"
          >
            ← Dashboard
          </a>

          <div className="flex items-center gap-3">
            <StrideLogo width={120} />
            <span className="max-w-[45%] truncate rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              {lesson.category}
            </span>
          </div>
        </header>

        <section className="mt-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            AI Generated Lesson
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
            {lesson.title}
          </h1>

          <div className="mt-3 flex flex-wrap gap-2 text-xs text-zinc-500">
            <span className="rounded-full bg-zinc-900 px-3 py-1">
              {lesson.topic}
            </span>

            <span className="rounded-full bg-zinc-900 px-3 py-1 capitalize">
              {lesson.difficulty}
            </span>
          </div>

          <p className="mt-5 text-base leading-7 text-zinc-400 sm:text-lg">
            {lesson.introduction}
          </p>
        </section>

        <section className="mt-8 rounded-3xl border border-cyan-500/20 bg-cyan-950/20 p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Think of it like this
          </p>

          <p className="mt-3 leading-7 text-zinc-300">
            {lesson.analogy}
          </p>
        </section>

        <section className="mt-8 space-y-5">
          {lesson.sections.map((section) => (
            <article
              key={section.heading}
              className="rounded-3xl border border-zinc-800/80 bg-white/[0.03] p-5 sm:p-6"
            >
              <h2 className="text-xl font-bold">
                {section.heading}
              </h2>

              <p className="mt-4 leading-7 text-zinc-400">
                {section.content}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-8 rounded-3xl border border-zinc-800/80 bg-white/[0.03] p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Key points
          </p>

          <div className="mt-5 space-y-3">
            {lesson.keyPoints.map((point, index) => (
              <div
                key={`${index}-${point}`}
                className="flex gap-3 rounded-xl bg-[#08090d] p-4"
              >
                <span className="font-bold text-cyan-400">
                  {index + 1}
                </span>

                <p className="text-sm leading-6 text-zinc-300">
                  {point}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                Knowledge check
              </p>

              <h2 className="mt-2 text-2xl font-bold">
                Question {questionIndex + 1} of{" "}
                {lesson.questions.length}
              </h2>
            </div>

            <span className="shrink-0 text-sm text-zinc-500">
              {Math.round(
                ((questionIndex + 1) /
                  lesson.questions.length) *
                  100,
              )}
              %
            </span>
          </div>

          <div className="mb-6 h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-cyan-400 transition-all duration-300"
              style={{
                width: `${
                  ((questionIndex + 1) /
                    lesson.questions.length) *
                  100
                }%`,
              }}
            />
          </div>

          <div className="rounded-3xl border border-zinc-800/80 bg-white/[0.03] p-5 sm:p-7">
            <h3 className="text-lg font-bold leading-7 sm:text-xl">
              {question.question}
            </h3>

            {question.type === "multiple_choice" &&
              question.options && (
                <div className="mt-6 grid gap-3">
                  {question.options.map((option, index) => {
                    const selected =
                      currentAnswer === index;

                    const correct =
                      submitted &&
                      index === question.correctAnswer;

                    const incorrect =
                      submitted &&
                      selected &&
                      index !== question.correctAnswer;

                    return (
                      <button
                        key={`${question.id}-${index}`}
                        type="button"
                        disabled={submitted}
                        onClick={() =>
                          selectAnswer(
                            question.id,
                            index,
                          )
                        }
                        className={`w-full min-w-0 rounded-2xl border p-4 text-left text-sm leading-6 transition sm:p-5 ${
                          correct
                            ? "border-green-500/60 bg-green-500/10 text-green-300"
                            : incorrect
                              ? "border-red-500/60 bg-red-500/10 text-red-300"
                              : selected
                                ? "border-cyan-400 bg-cyan-400/10 text-cyan-200"
                                : "border-zinc-700 bg-[#08090d] text-zinc-300 hover:border-cyan-500/60 hover:bg-cyan-950/20"
                        }`}
                      >
                        <span className="mr-3 font-bold">
                          {String.fromCharCode(
                            65 + index,
                          )}
                          .
                        </span>

                        <span className="break-words">
                          {option}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

            {question.type === "written" && (
              <div className="mt-6">
                <textarea
                  disabled={submitted}
                  value={String(
                    currentAnswer ?? "",
                  )}
                  onChange={(event) =>
                    selectAnswer(
                      question.id,
                      event.target.value,
                    )
                  }
                  placeholder="Explain the answer in your own words..."
                  className="min-h-40 w-full resize-y rounded-2xl border border-zinc-700 bg-[#08090d] p-4 text-sm leading-6 text-white outline-none placeholder:text-zinc-600 focus:border-cyan-400"
                />

                <p className="mt-2 text-xs text-zinc-600">
                  Stride will use AI to evaluate your explanation.
                </p>
              </div>
            )}

            {submitted &&
              question.type === "multiple_choice" &&
              question.explanation && (
                <div className="mt-5 rounded-2xl bg-[#08090d] p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                    Explanation
                  </p>

                  <p className="mt-2 text-sm leading-6 text-zinc-400">
                    {question.explanation}
                  </p>
                </div>
              )}

            {submitted &&
              question.type === "written" &&
              currentEvaluation && (
                <div className="mt-5 rounded-2xl border border-cyan-500/20 bg-cyan-400/5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                      AI Evaluation
                    </p>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        currentEvaluation.correct
                          ? "bg-green-400/10 text-green-300"
                          : "bg-orange-400/10 text-orange-300"
                      }`}
                    >
                      {currentEvaluation.score}%
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-7 text-zinc-300">
                    {currentEvaluation.feedback}
                  </p>

                  {currentEvaluation.strength && (
                    <div className="mt-4">
                      <p className="text-xs font-semibold uppercase tracking-widest text-green-400">
                        Strength
                      </p>

                      <p className="mt-1 text-sm leading-6 text-zinc-500">
                        {currentEvaluation.strength}
                      </p>
                    </div>
                  )}

                  {currentEvaluation.weakConcept && (
                    <div className="mt-4">
                      <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
                        Keep improving
                      </p>

                      <p className="mt-1 text-sm leading-6 text-zinc-500">
                        {currentEvaluation.weakConcept}
                      </p>
                    </div>
                  )}
                </div>
              )}
          </div>

          {!submitted ? (
            <button
              type="button"
              disabled={
                evaluating ||
                currentAnswer === undefined ||
                currentAnswer === ""
              }
              onClick={() => {
                if (isLastQuestion) {
                  finishLesson();
                } else {
                  setQuestionIndex(
                    (current) => current + 1,
                  );
                }
              }}
              className="mt-5 w-full rounded-2xl bg-cyan-400 px-5 py-4 font-bold text-black transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {evaluating
                ? "AI is evaluating..."
                : isLastQuestion
                  ? "Finish Lesson"
                  : "Next Question →"}
            </button>
          ) : (
            <div className="mt-6 rounded-3xl border border-cyan-500/20 bg-cyan-400/5 p-6 text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
                Lesson complete
              </p>

              <p className="mt-3 text-4xl font-bold">
                {score}%
              </p>

              <p className="mt-2 text-sm leading-6 text-zinc-500">
                {saving
                  ? "Saving your progress..."
                  : saved
                    ? "✓ Progress saved successfully."
                    : "Your progress could not be linked to a profile."}
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = "/";
                  }}
                  className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-black transition hover:bg-zinc-200"
                >
                  Return to Dashboard
                </button>

                <button
                  type="button"
                  onClick={() => {
                    window.location.reload();
                  }}
                  className="rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-300 transition hover:border-cyan-500 hover:text-white"
                >
                  New Lesson
                </button>
              </div>
                          </div>
                  )}
                </section>

          <footer className="mt-12 text-center text-xs text-zinc-600">
            Every lesson reflects your last result.
          </footer>
        </div>
      </main>
    );
  }
