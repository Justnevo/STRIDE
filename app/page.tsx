"use client";

import StrideLogo from "../components/brand/StrideLogo";
import StrideIcon from "../components/brand/StrideIcon";

import { useEffect, useState } from "react";

type Profile = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
};

type ProgressRecord = {
  id: string;
  userId: string;
  topic: string;
  category: string | null;
  progress: number;
  weakConcept: string | null;
  updatedAt: string;
};

const topics = [
  {
    name: "Blockchain",
    icon: "⛓",
    next: "Proof of Stake",
  },
  {
    name: "Artificial Intelligence",
    icon: "✦",
    next: "Neural Networks",
  },
  {
    name: "Web Development",
    icon: "⌘",
    next: "React Fundamentals",
  },
  {
    name: "Mathematics",
    icon: "∑",
    next: "Algebra",
  },
];

export default function Home() {
  const [selectedTopic, setSelectedTopic] = useState("Blockchain");
  const [initial, setInitial] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    streak: 0,
    accuracy: 0,
    lessons: 0,
    mastered: 0,
  });

  useEffect(() => {
    async function loadDashboard() {
      try {
        const stored = localStorage.getItem("stride_profile");

        if (!stored) {
          setLoading(false);
          return;
        }

        const parsedProfile: Profile = JSON.parse(stored);

        if (!parsedProfile.id) {
          setLoading(false);
          return;
        }

        setProfile(parsedProfile);

        if (parsedProfile.name) {
          setInitial(
            parsedProfile.name.trim().charAt(0).toUpperCase(),
          );
        }

        const response = await fetch(
          `/api/progress?userId=${encodeURIComponent(parsedProfile.id)}`,
        );

        if (!response.ok) {
          throw new Error("Unable to load progress");
        }

        const data = await response.json();

        const records: ProgressRecord[] = Array.isArray(data.progress)
          ? data.progress
          : [];

        setProgress(records);

        const completedLessons = records.filter(
          (item) => item.progress >= 100,
        ).length;

        const masteredTopics = records.filter(
          (item) => item.progress >= 80,
        ).length;

        setStats({
          streak: calculateStreak(records),
          accuracy: calculateAccuracy(records),
          lessons: completedLessons,
          mastered: masteredTopics,
        });
      } catch (error) {
        console.error("Dashboard loading error:", error);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  // Progress rows are saved per subtopic (e.g. "Neural Networks") with a
  // parent `category` (e.g. "Artificial Intelligence"). The topic cards on
  // this page are keyed by category name, so matching must happen on
  // `category`, not `topic` — matching on `topic` here meant progress bars
  // almost never reflected a completed lesson.
  function findProgressRecord(categoryName: string) {
    return progress.find(
      (item) =>
        (item.category ?? "").toLowerCase() === categoryName.toLowerCase(),
    );
  }

  function getTopicProgress(categoryName: string) {
    const record = findProgressRecord(categoryName);
    return record ? Math.max(0, Math.min(100, record.progress)) : 0;
  }

  const selectedProgress = getTopicProgress(selectedTopic);

  const selectedTopicData =
    topics.find((topic) => topic.name === selectedTopic) ?? topics[0];

  // "Continue learning" should surface whichever topic the learner most
  // recently made progress in, falling back to the selected topic if they
  // have no history yet, instead of a hardcoded "Blockchain" placeholder.
  const mostRecentProgress = [...progress].sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )[0];

  const continueTopicData =
    topics.find(
      (topic) =>
        topic.name.toLowerCase() ===
        (mostRecentProgress?.category ?? "").toLowerCase(),
    ) ?? selectedTopicData;

  const continueProgress = getTopicProgress(continueTopicData.name);

  function lessonHref(topic: { name: string; next: string }) {
    return `/lesson?category=${encodeURIComponent(
      topic.name,
    )}&topic=${encodeURIComponent(topic.next)}`;
  }

  return (
    <main className="min-h-screen bg-[#08090d] text-white">
      <div className="mx-auto max-w-6xl px-5 pb-28 pt-6 sm:px-8">

        {/* Header */}
        <header className="sticky top-4 z-40 flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-[#0d1119]/90 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-5">
          <StrideLogo width={154} href="/" />

          <nav className="hidden items-center gap-1 md:flex">
            <a href="#paths" className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white">Learn</a>
            <a href="/challenge" className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white">Challenge</a>
            <a href="/personalized" className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white">Personalized</a>
          </nav>

          {initial && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem("stride_profile");
                  window.location.href = "/profile";
                }}
                className="text-xs font-medium text-zinc-500 transition hover:text-red-300"
              >
                Sign out
              </button>

              <a
                href="/profile"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-sm font-bold text-cyan-300 transition hover:border-cyan-500"
              >
                {initial}
              </a>
            </div>
          )}
        </header>

        {/* Welcome */}
        <section className="relative mt-10 overflow-hidden rounded-[2rem] border border-zinc-800/80 bg-gradient-to-br from-[#111827] via-[#0c111b] to-[#08090d] px-6 py-9 shadow-2xl shadow-cyan-950/10 sm:px-8 sm:py-10">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-400">
              YOUR LEARNING SPACE
            </p>

            <h2 className="mt-3 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
              {profile ? `Welcome back, ${profile.name.split(" ")[0]}.` : "Keep making progress."}
            </h2>

            <p className="mt-4 max-w-xl text-base leading-7 text-zinc-400">
              Stride adapts your learning journey as you improve, helping you
              understand concepts and move forward instead of starting over.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={lessonHref(continueTopicData)}
                className="inline-flex items-center rounded-xl bg-cyan-400 px-5 py-3 text-sm font-bold text-black shadow-lg shadow-cyan-500/10 transition hover:-translate-y-0.5 hover:bg-cyan-300"
              >
                Continue learning →
              </a>
              <a
                href="/personalized"
                className="inline-flex items-center rounded-xl border border-zinc-700 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-white/[0.06]"
              >
                View learning plan
              </a>
              {!profile && !loading && (
                <a
                  href="/profile"
                  className="inline-flex items-center rounded-xl border border-cyan-500/30 bg-cyan-400/5 px-5 py-3 text-sm font-semibold text-cyan-300 transition hover:border-cyan-400 hover:bg-cyan-400/10"
                >
                  Create your profile
                </a>
              )}
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat
            label="Streak"
            value={loading ? "…" : String(stats.streak)}
            suffix="days"
            icon="🔥"
          />

          <Stat
            label="Accuracy"
            value={loading ? "…" : String(stats.accuracy)}
            suffix="%"
            icon="◎"
          />

          <Stat
            label="Lessons"
            value={loading ? "…" : String(stats.lessons)}
            suffix=""
            icon="✓"
          />

          <Stat
            label="Mastered"
            value={loading ? "…" : String(stats.mastered)}
            suffix=""
            icon="◆"
          />
        </section>

        {/* Continue Learning */}
        <section className="mt-5 overflow-hidden rounded-[2rem] border border-zinc-800/80 bg-[#0d1119] shadow-xl shadow-black/20">
          <div className="border-b border-zinc-800 px-6 py-5 sm:px-7">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                  Continue learning
                </p>

                <h3 className="mt-2 text-xl font-bold">
                  {continueTopicData.name}
                </h3>
              </div>

              <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                {continueProgress}%
              </span>
            </div>
          </div>

          <div className="grid gap-6 px-6 py-7 sm:grid-cols-[auto_1fr] sm:items-center sm:px-7">
            <div className="hidden h-32 w-32 items-center justify-center rounded-3xl border border-cyan-400/10 bg-cyan-400/[0.04] sm:flex">
              <StrideIcon size={112} />
            </div>

            <div>
            <p className="text-sm text-zinc-500">
              Next up
            </p>

            <h4 className="mt-2 text-2xl font-semibold">
              {continueTopicData.next}
            </h4>

            {(() => {
              const record = findProgressRecord(continueTopicData.name);

              if (!record?.weakConcept) {
                return (
                  <p className="mt-2 max-w-xl leading-6 text-zinc-400">
                    Stride will pick up right where you left off and adapt
                    this lesson to your latest results.
                  </p>
                );
              }

              return (
                <div className="mt-3 inline-flex max-w-xl items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3">
                  <span className="mt-0.5 text-amber-300">◆</span>
                  <p className="text-sm leading-6 text-zinc-300">
                    Stride noticed you're still working on{" "}
                    <span className="font-semibold text-amber-200">
                      {record.weakConcept}
                    </span>
                    . Your next lesson will reinforce it before moving on.
                  </p>
                </div>
              );
            })()}

            <div className="mt-6">
              <div className="mb-2 flex justify-between text-xs">
                <span className="text-zinc-500">
                  Learning path
                </span>

                <span className="text-zinc-300">
                  {continueProgress}%
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all duration-500"
                  style={{
                    width: `${continueProgress}%`,
                  }}
                />
              </div>
            </div>

            <a
              href={lessonHref(continueTopicData)}
              className="mt-7 inline-flex rounded-xl bg-cyan-400 px-5 py-3 text-sm font-bold text-black shadow-lg shadow-cyan-500/10 transition hover:-translate-y-0.5 hover:bg-cyan-300"
            >
              {continueProgress >= 100
                ? "Review lesson →"
                : "Continue lesson →"}
            </a>
            </div>
          </div>
        </section>

        {/* Momentum */}
        <section className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-zinc-800/80 bg-[#0d1119] p-6 shadow-lg shadow-black/10">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
                  Your momentum
                </p>

                <h3 className="mt-2 text-xl font-bold">
                  {stats.streak} day streak
                </h3>
              </div>

              <span className="text-2xl">🔥</span>
            </div>

            <p className="mt-3 text-sm leading-6 text-zinc-500">
              Keep learning to build your streak.
            </p>

            <div className="mt-5 flex gap-2">
              {["M", "T", "W", "T", "F", "S", "S"].map(
                (day, index) => (
                  <div
                    key={`${day}-${index}`}
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold ${
                      index < Math.min(stats.streak, 7)
                        ? "bg-orange-400 text-black"
                        : "bg-zinc-800 text-zinc-500"
                    }`}
                  >
                    {day}
                  </div>
                ),
              )}
            </div>
          </div>

          {/* Monthly Challenge */}
          <div className="rounded-3xl border border-zinc-800/80 bg-[#0d1119] p-6 shadow-lg shadow-black/10">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                  Monthly challenge
                </p>

                <h3 className="mt-2 text-xl font-bold">
                  August Challenge
                </h3>
              </div>

              <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-[10px] font-semibold text-zinc-400">
                OPTIONAL
              </span>
            </div>

            <p className="mt-3 text-sm leading-6 text-zinc-500">
              Learn consistently and compete with other learners this month.
            </p>

            <a
              href="/challenge"
              className="mt-5 inline-flex text-sm font-semibold text-cyan-300 hover:text-cyan-200"
            >
              View challenge →
            </a>
          </div>
        </section>

        {/* Learning Path */}
        <section id="paths" className="mt-12">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              Explore
            </p>

            <h3 className="mt-2 text-2xl font-bold">
              Your learning paths
            </h3>

            <p className="mt-2 text-sm text-zinc-500">
              Choose a topic and Stride will adapt as you progress.
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {topics.map((topic) => {
              const selected = selectedTopic === topic.name;
              const topicProgress = getTopicProgress(topic.name);

              return (
                <button
                  key={topic.name}
                  type="button"
                  onClick={() => setSelectedTopic(topic.name)}
                  className={`group rounded-2xl border p-5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 ${
                    selected
                      ? "border-cyan-500/60 bg-cyan-400/[0.06]"
                      : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg transition ${
                          selected
                            ? "bg-cyan-400/10 text-cyan-300"
                            : "bg-zinc-900 text-zinc-400"
                        }`}
                      >
                        {topic.icon}
                      </span>

                      <div>
                        <h4 className="font-semibold">
                          {topic.name}
                        </h4>

                        <p className="mt-1 text-xs text-zinc-500">
                          Next: {topic.next}
                        </p>
                      </div>
                    </div>

                    <span className="text-sm font-semibold text-zinc-400">
                      {topicProgress}%
                    </span>
                  </div>

                  <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-cyan-400 transition-all duration-500"
                      style={{
                        width: `${topicProgress}%`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 px-5 py-4">
            <p className="text-xs uppercase tracking-widest text-zinc-600">
              Selected path
            </p>

            <div className="mt-2 flex items-center justify-between">
              <div>
                <p className="font-semibold text-white">
                  {selectedTopicData.name}
                </p>

                <p className="mt-1 text-xs text-zinc-500">
                  Next: {selectedTopicData.next}
                </p>
              </div>

              <span className="text-lg font-bold text-cyan-300">
                {selectedProgress}%
              </span>
            </div>

            <a
              href={lessonHref(selectedTopicData)}
              className="mt-4 inline-flex rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-cyan-300"
            >
              {selectedProgress >= 100
                ? "Review lesson →"
                : "Start lesson →"}
            </a>
          </div>
        </section>

        {/* Bottom navigation */}
        <nav className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-around rounded-2xl border border-zinc-800 bg-[#0d0f14]/95 px-3 py-3 shadow-2xl backdrop-blur">
          <NavItem
            href="/"
            label="Home"
            icon="⌂"
            active
          />

          <NavItem
            href={lessonHref(selectedTopicData)}
            label="Learn"
            icon="◈"
          />

          <NavItem
            href="/challenge"
            label="Challenge"
            icon="🏆"
          />

          <NavItem
            href="/profile"
            label="Profile"
            icon={initial || "?"}
          />
        </nav>

        <footer className="mt-16 border-t border-zinc-900 pt-6 text-center text-xs text-zinc-600">
          <span className="font-semibold tracking-wide text-zinc-500">STRIDE</span> — Learn at your pace. Keep moving.
        </footer>
      </div>
    </main>
  );
}

function calculateAccuracy(records: ProgressRecord[]) {
  if (records.length === 0) {
    return 0;
  }

  const total = records.reduce(
    (sum, record) => sum + record.progress,
    0,
  );

  return Math.round(total / records.length);
}

function calculateStreak(records: ProgressRecord[]) {
  if (records.length === 0) {
    return 0;
  }

  const dates = Array.from(
    new Set(
      records.map((record) =>
        new Date(record.updatedAt).toISOString().slice(0, 10),
      ),
    ),
  ).sort((a, b) => (a < b ? 1 : -1));

  let streak = 1;

  for (let i = 1; i < dates.length; i += 1) {
    const current = new Date(`${dates[i - 1]}T00:00:00`);
    const previous = new Date(`${dates[i]}T00:00:00`);

    const difference =
      (current.getTime() - previous.getTime()) /
      (1000 * 60 * 60 * 24);

    if (difference === 1) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

function Stat({
  label,
  value,
  suffix,
  icon,
}: {
  label: string;
  value: string;
  suffix: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-[#0d1119] p-4 shadow-lg shadow-black/10 transition hover:border-zinc-700">
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-500">
          {label}
        </span>

        <span className="text-sm">
          {icon}
        </span>
      </div>

      <p className="mt-3 text-2xl font-bold">
        {value}

        {suffix && (
          <span className="ml-1 text-sm font-medium text-zinc-500">
            {suffix}
          </span>
        )}
      </p>
    </div>
  );
}

function NavItem({
  href,
  label,
  icon,
  active = false,
}: {
  href: string;
  label: string;
  icon: string;
  active?: boolean;
}) {
  return (
    <a
      href={href}
      className={`flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-2 text-[10px] font-medium transition ${
        active
          ? "bg-cyan-400/10 text-cyan-300"
          : "text-zinc-500 hover:text-white"
      }`}
    >
      <span className="text-base">
        {icon}
      </span>

      {label}
    </a>
  );
}
