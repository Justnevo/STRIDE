"use client";

import StrideLogo from "../../components/brand/StrideLogo";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Question = {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
};

type Stats = {
  streak?: number;
  accuracy?: number;
};

type LeaderboardEntry = {
  rank: number;
  userId: string;
  name: string | null;
  points: number;
  lessonsCompleted: number;
  quizzesPassed: number;
  quizScore: number;
  aiScore: number;
};

const QUESTIONS: Question[] = [
  {
    id: "nn-1",
    question: "What is the primary purpose of an activation function in a neural network?",
    options: [
      "To introduce non-linearity",
      "To store training data",
      "To increase the dataset size",
      "To remove all weights",
    ],
    correctAnswer: 0,
    explanation:
      "Activation functions introduce non-linearity, allowing neural networks to learn complex relationships.",
  },
  {
    id: "nn-2",
    question: "Which algorithm is commonly used to update neural-network weights during training?",
    options: [
      "Breadth-first search",
      "Gradient descent",
      "Binary search",
      "K-means only",
    ],
    correctAnswer: 1,
    explanation:
      "Gradient descent adjusts model parameters in the direction that reduces the loss.",
  },
  {
    id: "nn-3",
    question: "What does backpropagation calculate?",
    options: [
      "The number of training examples",
      "Gradients of the loss with respect to model parameters",
      "The final deployment URL",
      "The size of the database",
    ],
    correctAnswer: 1,
    explanation:
      "Backpropagation efficiently computes gradients used to update neural-network parameters.",
  },
  {
    id: "nn-4",
    question: "What is overfitting?",
    options: [
      "A model performs well on training data but poorly on unseen data",
      "A model has no parameters",
      "A model always predicts the same class",
      "A model cannot be trained",
    ],
    correctAnswer: 0,
    explanation:
      "Overfitting happens when a model learns the training data too specifically and generalizes poorly.",
  },
  {
    id: "nn-5",
    question: "Why are hidden layers useful in neural networks?",
    options: [
      "They allow the network to learn intermediate representations",
      "They guarantee 100% accuracy",
      "They eliminate the need for data",
      "They prevent every possible error",
    ],
    correctAnswer: 0,
    explanation:
      "Hidden layers transform inputs into increasingly useful representations for the task.",
  },
];

export default function ChallengePage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);

  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [complete, setComplete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [myPoints, setMyPoints] = useState(0);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [challengeTitle, setChallengeTitle] = useState("Monthly Challenge");

  const question = QUESTIONS[questionIndex];

  const score = useMemo(
    () =>
      QUESTIONS.reduce(
        (total, item) =>
          total + (answers[item.id] === item.correctAnswer ? 1 : 0),
        0,
      ),
    [answers],
  );

  const percentage = Math.round((score / QUESTIONS.length) * 100);
  const xp = score * 20;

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

    void loadStats();
    void joinChallenge();
    void loadLeaderboard();
  }, [userId]);

  async function loadStats() {
    if (!userId) return;

    try {
      const response = await fetch(
        `/api/stats?userId=${encodeURIComponent(userId)}`,
        { cache: "no-store" },
      );

      if (!response.ok) return;

      const data = await response.json();
      setStats({
        streak: data?.stats?.streak ?? data?.streak,
        accuracy: data?.stats?.accuracy ?? data?.accuracy,
      });
    } catch {
      // Stats are optional for the challenge screen.
    }
  }

  async function loadLeaderboard() {
    if (!userId) return;

    try {
      const response = await fetch(
        `/api/challenge?userId=${encodeURIComponent(userId)}`,
        { cache: "no-store" },
      );

      if (!response.ok) return;

      const data = await response.json();

      const rows: LeaderboardEntry[] = Array.isArray(data?.leaderboard)
        ? data.leaderboard
        : [];

      setLeaderboard(rows);

      if (data?.challenge?.title) {
        setChallengeTitle(data.challenge.title);
      }

      const mine = rows.find((row) => row.userId === userId);

      if (mine) {
        setMyPoints(mine.points);
        setMyRank(mine.rank);
      } else if (data?.participant) {
        setMyPoints(Number(data.participant.points ?? 0));
        setMyRank(null);
      }
    } catch (error) {
      console.error("Leaderboard load error:", error);
    }
  }

  async function joinChallenge() {
    if (!userId) return;

    try {
      await fetch("/api/challenge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          action: "join",
        }),
      });
    } catch (error) {
      console.error("Challenge join error:", error);
    }
  }

  function selectAnswer(index: number) {
    if (submitted) return;
    setSelectedAnswer(index);
  }

  async function submitAnswer() {
    if (selectedAnswer === null || submitted || !userId) return;

    const nextAnswers = {
      ...answers,
      [question.id]: selectedAnswer,
    };

    setAnswers(nextAnswers);
    setSubmitted(true);

    try {
      await fetch("/api/challenge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          action: "activity",
          type: "quiz_passed",
          score:
            selectedAnswer === question.correctAnswer ? 100 : 0,
          metadata: {
            activityId: `challenge:${question.id}`,
            quizId: question.id,
            topic: "Neural Networks",
          },
        }),
      });
    } catch (error) {
      console.error("Challenge activity error:", error);
    }
  }

  async function finishChallenge(
    finalAnswers: Record<string, number>,
  ) {
    if (!userId) {
      setSaveMessage("Create a profile to save your challenge results.");
      return;
    }

    setSaving(true);
    setSaveMessage("");

    const finalScore = QUESTIONS.reduce(
      (total, item) =>
        total + (finalAnswers[item.id] === item.correctAnswer ? 1 : 0),
      0,
    );

    const finalPercentage = Math.round(
      (finalScore / QUESTIONS.length) * 100,
    );

    const weakQuestion = QUESTIONS.find(
      (item) => finalAnswers[item.id] !== item.correctAnswer,
    );

    try {
      const progressResponse = await fetch("/api/progress", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          topic: "Neural Networks",
          category: "Artificial Intelligence",
          progress: finalPercentage,
          score: finalPercentage,
          weakConcept: weakQuestion
            ? weakQuestion.question
            : "",
          lastLessonId: "monthly-challenge-neural-networks",
        }),
      });

      const progressData = await progressResponse
        .json()
        .catch(() => null);

      if (!progressResponse.ok) {
        throw new Error(
          progressData?.error || "Failed to save progress.",
        );
      }

      const activityResponse = await fetch("/api/challenge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          action: "activity",
          type: "lesson_completed",
          metadata: {
            activityId: "challenge:neural-networks:completed",
            lessonId: "monthly-challenge-neural-networks",
            topic: "Neural Networks",
          },
        }),
      });

      if (!activityResponse.ok) {
        const activityData = await activityResponse
          .json()
          .catch(() => null);

        throw new Error(
          activityData?.error || "Failed to record challenge completion.",
        );
      }

      setSaveMessage("Challenge result saved successfully.");
      await loadStats();
      await loadLeaderboard();
    } catch (error) {
      console.error("Challenge save error:", error);
      setSaveMessage(
        "Challenge completed, but the result could not be fully saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  function nextQuestion() {
    if (questionIndex < QUESTIONS.length - 1) {
      setQuestionIndex((current) => current + 1);
      setSelectedAnswer(null);
      setSubmitted(false);
      return;
    }

    const finalAnswers = {
      ...answers,
      [question.id]: selectedAnswer ?? -1,
    };

    setAnswers(finalAnswers);
    setComplete(true);
    void finishChallenge(finalAnswers);
  }

  function restartChallenge() {
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setAnswers({});
    setSubmitted(false);
    setComplete(false);
    setSaveMessage("");
  }


  if (complete) {
    return (
      <main className="min-h-screen bg-[#08090d] px-5 py-8 pb-32 text-white">
        <div className="mx-auto max-w-2xl">
          <div className="sticky top-4 z-40 mb-8 flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-[#0d1119]/90 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-5">
            <Link
              href="/"
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 transition hover:bg-white/5"
            >
              ← Home
            </Link>

            <StrideLogo width={120} />
          </div>

          <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-7 text-center shadow-2xl">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-cyan-400/10 text-4xl">
              🏆
            </div>

            <p className="mb-2 text-sm font-medium uppercase tracking-[0.25em] text-cyan-300">
              Challenge Complete
            </p>

            <h1 className="text-4xl font-bold">Great work!</h1>

            <div className="mt-8 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-white/5 p-4">
                <div className="text-3xl font-bold">{percentage}%</div>
                <div className="mt-1 text-xs text-white/40">
                  Score
                </div>
              </div>

              <div className="rounded-2xl bg-white/5 p-4">
                <div className="text-3xl font-bold">+{xp}</div>
                <div className="mt-1 text-xs text-white/40">
                  XP
                </div>
              </div>

              <div className="rounded-2xl bg-white/5 p-4">
                <div className="text-3xl font-bold">
                  {stats?.streak ?? "—"}
                </div>
                <div className="mt-1 text-xs text-white/40">
                  Streak
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5">
              <p className="text-white/70">
                You answered{" "}
                <span className="font-semibold text-white">
                  {score} of {QUESTIONS.length}
                </span>{" "}
                questions correctly.
              </p>

              {percentage >= 80 ? (
                <p className="mt-2 text-sm text-cyan-300">
                  Excellent! You&apos;re showing strong understanding.
                </p>
              ) : percentage >= 60 ? (
                <p className="mt-2 text-sm text-yellow-300">
                  Good progress. A little more practice will strengthen
                  your understanding.
                </p>
              ) : (
                <p className="mt-2 text-sm text-orange-300">
                  Keep going. Review the concepts and try the challenge
                  again.
                </p>
              )}
            </div>

            {saving && (
              <p className="mt-5 text-sm text-white/40">
                Saving your progress…
              </p>
            )}

            {!saving && saveMessage && (
              <p className="mt-5 text-sm text-cyan-300">
                {saveMessage}
              </p>
            )}

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={restartChallenge}
                className="flex-1 rounded-2xl bg-cyan-400 px-5 py-4 font-semibold text-black transition hover:bg-cyan-300"
              >
                Try Again
              </button>

              <Link
                href="/"
                className="flex-1 rounded-2xl border border-white/10 px-5 py-4 font-semibold text-white transition hover:bg-white/5"
              >
                Back to Home
              </Link>
            </div>
          </section>

          <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Leaderboard</h2>

              {myRank && (
                <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                  You're #{myRank} · {myPoints} pts
                </span>
              )}
            </div>

            {leaderboard.length === 0 ? (
              <p className="mt-4 text-sm text-white/40">
                Be the first to score points this month. Invite a friend
                to join the challenge too.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {leaderboard.slice(0, 8).map((entry) => {
                  const isMe = entry.userId === userId;

                  return (
                    <div
                      key={entry.userId}
                      className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                        isMe
                          ? "border-cyan-400/40 bg-cyan-400/[0.06]"
                          : "border-white/5 bg-white/[0.02]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                            entry.rank === 1
                              ? "bg-amber-400/20 text-amber-300"
                              : entry.rank === 2
                                ? "bg-zinc-300/20 text-zinc-200"
                                : entry.rank === 3
                                  ? "bg-orange-400/20 text-orange-300"
                                  : "bg-white/5 text-white/40"
                          }`}
                        >
                          {entry.rank}
                        </span>

                        <span className="text-sm font-medium">
                          {isMe ? "You" : entry.name || "Learner"}
                        </span>
                      </div>

                      <span className="text-sm font-semibold text-cyan-300">
                        {entry.points} pts
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    );
  }

  if (profileChecked && !userId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090d] px-5 text-center text-white">
        <div>
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-400/10 text-3xl">
            🏆
          </div>

          <h1 className="text-2xl font-bold">
            Create a profile to join the challenge
          </h1>

          <p className="mt-3 max-w-sm text-sm leading-6 text-white/50">
            The monthly challenge tracks your points and ranks you against
            other learners. You'll need a profile first.
          </p>

          <a
            href="/profile"
            className="mt-6 inline-flex rounded-2xl bg-cyan-400 px-6 py-3 font-semibold text-black transition hover:bg-cyan-300"
          >
            Create your profile →
          </a>
        </div>
      </main>
    );
  }

  const isCorrect =
    submitted && selectedAnswer === question.correctAnswer;

  return (
    <main className="min-h-screen bg-[#08090d] px-5 py-8 pb-32 text-white">
      <div className="mx-auto max-w-2xl">
        <div className="sticky top-4 z-40 mb-7 flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-[#0d1119]/90 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-5">
          <Link
            href="/"
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 transition hover:bg-white/5"
          >
            ← Home
          </Link>

          <div className="flex items-center gap-3">
            <StrideLogo width={120} />
            <span className="flex items-center gap-2 text-sm text-white/50">
              <span>🏆</span>
              {myRank ? `#${myRank} · ${myPoints} pts` : "Challenge"}
            </span>
          </div>
        </div>

        <section className="mb-5 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <div className="flex items-start justify-between gap-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-cyan-300">
                {challengeTitle}
              </p>

              <h1 className="mt-2 text-3xl font-bold">
                Neural Networks
              </h1>

              <p className="mt-1 text-sm text-white/45">
                Test what you&apos;ve learned.
              </p>
            </div>

            <div className="rounded-2xl bg-white/5 px-4 py-3 text-center">
              <div className="text-lg font-bold">
                {questionIndex + 1}/{QUESTIONS.length}
              </div>

              <div className="text-[10px] uppercase tracking-wider text-white/35">
                Question
              </div>
            </div>
          </div>

          <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-cyan-400 transition-all duration-300"
              style={{
                width: `${((questionIndex + 1) / QUESTIONS.length) * 100}%`,
              }}
            />
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="text-xl font-semibold leading-relaxed">
            {question.question}
          </h2>

          <div className="mt-6 space-y-3">
            {question.options.map((option, index) => {
              const selected = selectedAnswer === index;
              const correct = question.correctAnswer === index;

              let className =
                "w-full rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-left transition";

              if (!submitted && selected) {
                className =
                  "w-full rounded-2xl border border-cyan-400/60 bg-cyan-400/10 p-4 text-left transition";
              }

              if (submitted && correct) {
                className =
                  "w-full rounded-2xl border border-emerald-400/60 bg-emerald-400/10 p-4 text-left";
              }

              if (submitted && selected && !correct) {
                className =
                  "w-full rounded-2xl border border-red-400/60 bg-red-400/10 p-4 text-left";
              }

              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => selectAnswer(index)}
                  disabled={submitted}
                  className={className}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/5 text-sm text-white/50">
                      {String.fromCharCode(65 + index)}
                    </span>

                    <span className="text-sm leading-relaxed">
                      {option}
                    </span>

                    {submitted && correct && (
                      <span className="ml-auto text-emerald-300">
                        ✓
                      </span>
                    )}

                    {submitted && selected && !correct && (
                      <span className="ml-auto text-red-300">
                        ✕
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {submitted && (
            <div
              className={`mt-6 rounded-2xl border p-5 ${
                isCorrect
                  ? "border-emerald-400/20 bg-emerald-400/5"
                  : "border-orange-400/20 bg-orange-400/5"
              }`}
            >
              <p
                className={`font-semibold ${
                  isCorrect
                    ? "text-emerald-300"
                    : "text-orange-300"
                }`}
              >
                {isCorrect ? "✓ Correct!" : "Not quite."}
              </p>

              <p className="mt-2 text-sm leading-relaxed text-white/60">
                {question.explanation}
              </p>
            </div>
          )}

          <div className="mt-7">
            {!submitted ? (
              <button
                type="button"
                onClick={submitAnswer}
                disabled={selectedAnswer === null}
                className="w-full rounded-2xl bg-cyan-400 px-5 py-4 font-semibold text-black transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-30"
              >
                Submit Answer
              </button>
            ) : (
              <button
                type="button"
                onClick={nextQuestion}
                className="w-full rounded-2xl bg-cyan-400 px-5 py-4 font-semibold text-black transition hover:bg-cyan-300"
              >
                {questionIndex === QUESTIONS.length - 1
                  ? "Finish Challenge"
                  : "Next Question →"}
              </button>
            )}
          </div>
        </section>

        <section className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-center">
            <div className="text-xl">🔥</div>
            <div className="mt-1 text-lg font-bold">
              {stats?.streak ?? "—"}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-white/30">
              Streak
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-center">
            <div className="text-xl">⭐</div>
            <div className="mt-1 text-lg font-bold">
              {stats?.accuracy ?? "—"}%
            </div>
            <div className="text-[10px] uppercase tracking-wider text-white/30">
              Accuracy
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-center">
            <div className="text-xl">🏆</div>
            <div className="mt-1 text-lg font-bold">
              {score}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-white/30">
              Correct
            </div>
          </div>
        </section>

        <footer className="mt-10 text-center text-xs text-white/20">
          Every lesson reflects your last result.
        </footer>
      </div>
    </main>
  );
}
