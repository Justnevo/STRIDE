"use client";

import StrideLogo from "../../components/brand/StrideLogo";

import { useEffect, useState } from "react";

type ProgressRow = {
  category: string | null;
  topic: string;
  progress: number;
  score: number | null;
  weakConcept: string | null;
};

type LessonQuestion = {
  id: string;
  type: "multiple_choice" | "written";
  question: string;
  options?: string[];
  correctAnswer?: number;
  expectedConcept?: string;
  explanation?: string;
};

type Lesson = {
  id: string;
  title: string;
  category: string;
  topic: string;
  difficulty: string;
  introduction?: string;
  analogy?: string;
  sections: { heading: string; content: string }[];
  keyPoints: string[];
  questions: LessonQuestion[];
};

const DEFAULT_CATEGORY = "Artificial Intelligence";
const DEFAULT_TOPIC = "Neural Networks";

export default function PersonalizedPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);

  const [category, setCategory] = useState(DEFAULT_CATEGORY);
  const [topic, setTopic] = useState(DEFAULT_TOPIC);
  const [score, setScore] = useState(0);
  const [weakConcept, setWeakConcept] = useState("");

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [understood, setUnderstood] = useState<null | "understood" | "needs_more">(
    null,
  );
  const [saving, setSaving] = useState(false);

  // Step 1: figure out who's asking, and what they actually need to work on.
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
    } finally {
      setProfileChecked(true);
    }
  }, []);

  useEffect(() => {
    if (!userId) return;

    async function pickFocusAndGenerate() {
      try {
        setLoading(true);
        setError("");

        let focusCategory = DEFAULT_CATEGORY;
        let focusTopic = DEFAULT_TOPIC;
        let focusScore = 0;
        let focusWeakConcept = "";

        try {
          const progressRes = await fetch(
            `/api/progress?userId=${encodeURIComponent(userId as string)}`,
          );

          if (progressRes.ok) {
            const data = await progressRes.json();
            const rows: ProgressRow[] = Array.isArray(data?.progress)
              ? data.progress
              : [];

            // Prefer a topic with a known weak concept and the lowest
            // progress -- that's the one that most needs reinforcement.
            const withWeakConcept = rows
              .filter((row) => row.weakConcept)
              .sort((a, b) => a.progress - b.progress);

            const chosen =
              withWeakConcept[0] ??
              [...rows].sort((a, b) => a.progress - b.progress)[0];

            if (chosen) {
              focusCategory = chosen.category || DEFAULT_CATEGORY;
              focusTopic = chosen.topic || DEFAULT_TOPIC;
              focusScore = Number(chosen.score ?? 0) || 0;
              focusWeakConcept = chosen.weakConcept || "";
            }
          }
        } catch (progressError) {
          console.error("Progress lookup error:", progressError);
          // Fall through with defaults -- a first-time learner with no
          // progress yet should still get a lesson, not an error.
        }

        setCategory(focusCategory);
        setTopic(focusTopic);
        setScore(focusScore);
        setWeakConcept(focusWeakConcept);

        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            category: focusCategory,
            topic: focusTopic,
            difficulty: "beginner",
            score: focusScore,
            weakConcept: focusWeakConcept,
            previousLessons: [],
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to generate lesson.");
        }

        if (!data.lesson) {
          throw new Error("The AI did not return a lesson.");
        }

        setLesson(data.lesson);
      } catch (err) {
        console.error(err);
        setError(
          err instanceof Error
            ? err.message
            : "We couldn't generate your lesson.",
        );
      } finally {
        setLoading(false);
      }
    }

    pickFocusAndGenerate();
  }, [userId]);

  async function recordLearningCheck(result: "understood" | "needs_more") {
    setUnderstood(result);

    if (!userId || !lesson) return;

    setSaving(true);

    try {
      // A self-reported "I understand" nudges progress forward; "I need
      // another explanation" keeps the weak concept active so the next
      // lesson keeps targeting it.
      const nextScore = result === "understood" ? Math.max(score, 70) : score;
      const nextWeakConcept =
        result === "understood" ? "" : weakConcept || lesson.topic;

      await Promise.all([
        fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            category: lesson.category,
            topic: lesson.topic,
            progress: nextScore,
            score: nextScore,
            weakConcept: nextWeakConcept,
            lastLessonId: lesson.id,
          }),
        }),
        fetch("/api/learning-history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            category: lesson.category,
            topic: lesson.topic,
            difficulty: lesson.difficulty || "beginner",
            score: nextScore,
            weakConcept: nextWeakConcept,
            strength:
              result === "understood"
                ? `Understood: ${lesson.title}`
                : "",
            lessonTitle: lesson.title,
            lessonId: lesson.id,
          }),
        }),
      ]);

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
          type: "lesson_completed",
          metadata: { activityId: `personalized:${lesson.id}` },
        }),
      });
    } catch (saveError) {
      console.error("Personalized save error:", saveError);
    } finally {
      setSaving(false);
    }
  }

  if (profileChecked && !userId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090d] px-5 text-center text-zinc-100">
        <div>
          <StrideLogo width={140} className="mx-auto mb-6" />

          <h1 className="text-2xl font-bold">
            Create a profile to get your next lesson
          </h1>

          <p className="mt-3 max-w-sm text-sm leading-6 text-zinc-400">
            STRIDE builds this lesson from your real progress, so it needs
            to know who you are first.
          </p>

          <a
            href="/profile"
            className="mt-6 inline-flex rounded-xl bg-cyan-400 px-6 py-3 font-semibold text-black transition hover:bg-cyan-300"
          >
            Create your profile →
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#08090d] text-zinc-100">
      <div className="mx-auto max-w-3xl px-5 py-8">

        {/* Header */}
        <header className="sticky top-4 z-40 mb-10 flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-[#0d1119]/90 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-5">
          <a
            href="/"
            className="text-sm text-zinc-400 hover:text-zinc-100"
          >
            ← Dashboard
          </a>

          <div className="flex items-center gap-3">
            <StrideLogo width={120} />
            <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              Your next lesson
            </span>
          </div>
        </header>

        {/* Hero */}
        <section>
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-600 text-2xl">
            ✦
          </div>

          <p className="text-sm font-semibold uppercase tracking-wider text-cyan-400">
            STRIDE AI
          </p>

          <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">
            Your lesson has been adapted.
          </h1>

          <p className="mt-5 text-lg leading-8 text-zinc-400">
            STRIDE looked at your real progress across every topic and
            built this lesson around what you actually need to work on.
          </p>
        </section>

        {/* Performance */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-sm text-zinc-500">
              {topic} score
            </p>

            <p className="mt-2 text-3xl font-bold">
              {score}%
            </p>
          </div>

          <div className="rounded-2xl border border-cyan-500/20 bg-cyan-950/20 p-5">
            <p className="text-sm text-zinc-500">
              Learning focus
            </p>

            <p className="mt-2 text-xl font-bold text-cyan-300">
              {weakConcept || topic}
            </p>
          </div>
        </section>

        {/* AI Lesson */}
        <section className="mt-8 rounded-2xl border border-cyan-500/20 bg-cyan-950/30 p-6">

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-600">
              ✨
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                AI-generated lesson
              </p>

              <h2 className="font-bold">
                {category} · {topic}
              </h2>
            </div>
          </div>

          {loading && (
            <div className="mt-8">
              <div className="animate-pulse space-y-4">
                <div className="h-5 w-3/4 rounded bg-zinc-800" />
                <div className="h-5 w-full rounded bg-zinc-800" />
                <div className="h-5 w-5/6 rounded bg-zinc-800" />
                <div className="h-24 w-full rounded-xl bg-zinc-900" />
              </div>

              <p className="mt-5 text-center text-sm text-zinc-500">
                STRIDE is building your lesson...
              </p>
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-5">
              <p className="font-semibold text-red-300">
                Something went wrong
              </p>

              <p className="mt-2 text-sm text-zinc-400">
                {error}
              </p>

              <button
                onClick={() => window.location.reload()}
                className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-950"
              >
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && lesson && (
            <div className="mt-7 space-y-6">
              <h3 className="text-2xl font-bold text-white">
                {lesson.title}
              </h3>

              {lesson.introduction && (
                <p className="leading-8 text-zinc-300">
                  {lesson.introduction}
                </p>
              )}

              {lesson.analogy && (
                <div className="rounded-xl border border-cyan-500/10 bg-cyan-950/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Think of it like this
                  </p>
                  <p className="mt-2 leading-7 text-zinc-300">
                    {lesson.analogy}
                  </p>
                </div>
              )}

              {lesson.sections?.map((section, index) => (
                <div key={index}>
                  <h4 className="text-lg font-semibold text-white">
                    {section.heading}
                  </h4>
                  <p className="mt-2 leading-7 text-zinc-300">
                    {section.content}
                  </p>
                </div>
              ))}

              {lesson.keyPoints?.length > 0 && (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Key points
                  </p>
                  <ul className="mt-3 space-y-2">
                    {lesson.keyPoints.map((point, index) => (
                      <li
                        key={index}
                        className="flex gap-2 text-sm leading-6 text-zinc-300"
                      >
                        <span className="text-cyan-400">◆</span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Learning check */}
        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">

          {!understood ? (
            <>
              <p className="text-sm font-semibold uppercase tracking-wider text-cyan-400">
                Learning check
              </p>

              <h2 className="mt-2 text-2xl font-bold">
                Does this explanation make sense?
              </h2>

              <p className="mt-3 leading-7 text-zinc-400">
                Your response updates your real progress and shapes what
                STRIDE teaches you next.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  onClick={() => recordLearningCheck("understood")}
                  disabled={!lesson || saving}
                  className="rounded-xl bg-white px-5 py-4 font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
                >
                  ✓ I understand
                </button>

                <button
                  onClick={() => recordLearningCheck("needs_more")}
                  disabled={!lesson || saving}
                  className="rounded-xl border border-zinc-700 px-5 py-4 font-semibold text-zinc-100 transition hover:border-cyan-500 disabled:opacity-50"
                >
                  I need another explanation
                </button>
              </div>
            </>
          ) : (
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10 text-2xl">
                ✓
              </div>

              <h2 className="mt-4 text-2xl font-bold">
                {understood === "understood" ? "Nice work!" : "Got it."}
              </h2>

              <p className="mt-2 text-zinc-400">
                {understood === "understood"
                  ? "Your progress on this topic just moved forward."
                  : `STRIDE will keep focusing on ${
                      weakConcept || lesson?.topic || "this concept"
                    } next time.`}
              </p>

              <a
                href="/"
                className="mt-6 inline-block rounded-xl bg-cyan-600 px-6 py-3 font-semibold hover:bg-cyan-500"
              >
                Back to Dashboard
              </a>
            </div>
          )}
        </section>

        <footer className="mt-10 pb-6 text-center text-xs text-zinc-600">
          STRIDE • Every lesson reflects your last result
        </footer>
      </div>
    </main>
  );
}
