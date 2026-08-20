"use client";

import { useEffect, useState } from "react";

export default function PersonalizedPage() {
  const [weakConcepts, setWeakConcepts] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [lesson, setLesson] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [understood, setUnderstood] = useState(false);

  useEffect(() => {
    async function generateLesson() {
      try {
        const savedConcepts = localStorage.getItem(
          "adaptlearn_weak_concepts",
        );

        const savedScore = localStorage.getItem(
          "adaptlearn_score",
        );

        const concepts = savedConcepts
          ? JSON.parse(savedConcepts)
          : ["Blockchain Consensus"];

        const learnerScore = savedScore
          ? JSON.parse(savedScore)
          : 0;

        setWeakConcepts(concepts);
        setScore(learnerScore);

        const response = await fetch("/api/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            concept: concepts[0] || "Blockchain Consensus",
            score: learnerScore,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to generate lesson.");
        }

        setLesson(data.lesson);
      } catch (err) {
        console.error(err);
        setError(
          "We couldn't generate your personalized lesson.",
        );
      } finally {
        setLoading(false);
      }
    }

    generateLesson();
  }, []);

  const focus =
    weakConcepts.length > 0
      ? weakConcepts[0]
      : "Blockchain Consensus";

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-3xl px-5 py-8">

        {/* Header */}
        <header className="mb-10 flex items-center justify-between">
          <a
            href="/"
            className="text-sm text-zinc-400 hover:text-zinc-100"
          >
            ← Dashboard
          </a>

          <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
            AI Personalized
          </span>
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
            STRIDE analyzed your quiz performance and created
            a learning experience focused on the areas where you
            need the most practice.
          </p>
        </section>

        {/* Performance */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-sm text-zinc-500">
              Previous quiz score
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
              {focus}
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
                Let&apos;s make this easier.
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
                STRIDE is creating your personalized lesson...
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

          {!loading && !error && (
            <div className="mt-7">
              <div className="whitespace-pre-wrap text-[16px] leading-8 text-zinc-300">
                {lesson}
              </div>
            </div>
          )}
        </section>

        {/* Focus areas */}
        {weakConcepts.length > 0 && (
          <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <h2 className="text-xl font-bold">
              Your focus areas
            </h2>

            <p className="mt-2 text-sm leading-6 text-zinc-400">
              STRIDE identified these areas from your quiz
              performance.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {weakConcepts.map((concept) => (
                <span
                  key={concept}
                  className="rounded-full bg-cyan-500/15 px-4 py-2 text-sm font-medium text-cyan-200"
                >
                  {concept}
                </span>
              ))}
            </div>
          </section>
        )}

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
                Your response helps STRIDE decide what to teach
                you next.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  onClick={() => setUnderstood(true)}
                  className="rounded-xl bg-white px-5 py-4 font-semibold text-zinc-950 hover:bg-zinc-200"
                >
                  ✓ I understand
                </button>

                <button
                  onClick={() => setUnderstood(true)}
                  className="rounded-xl border border-zinc-700 px-5 py-4 font-semibold text-zinc-100 hover:border-cyan-500"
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
                Nice work!
              </h2>

              <p className="mt-2 text-zinc-400">
                STRIDE has recorded your learning response.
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
          STRIDE • Learning that adapts to you
        </footer>
      </div>
    </main>
  );
}
