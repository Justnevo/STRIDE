import StrideLogo from "../brand/StrideLogo";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Pick a topic",
    body: "Choose from AI, Blockchain, Web Development, or Mathematics. Each one is tracked separately.",
  },
  {
    step: "02",
    title: "AI builds your lesson",
    body: "Not a static lesson bank. Every lesson is generated for you, based on what you already know.",
  },
  {
    step: "03",
    title: "Answer & get evaluated",
    body: "Multiple choice and written answers are both graded by AI, including why you got something wrong.",
  },
  {
    step: "04",
    title: "Your next lesson adapts",
    body: "Whatever you're weakest on gets reinforced automatically, instead of starting back at square one.",
  },
];

const FEATURES = [
  {
    id: "learning-paths",
    kicker: "LESSON GENERATION",
    title: "A lesson built around your gaps, not a generic curriculum.",
    body: "STRIDE reads your real learning history: your scores, your weak concepts, your past lessons. It generates the next lesson specifically to close the gap, so no two learners get the same path.",
    preview: "weak-concept",
  },
  {
    id: "quizzes",
    kicker: "SCORED BY CONCEPT",
    title: "Quizzes that tell you why, not just what.",
    body: "Every quiz is scored concept-by-concept, so you see exactly which ideas need more work instead of a single pass/fail number.",
    preview: "concept-scores",
  },
  {
    id: "progress",
    kicker: "PROGRESS TRACKING",
    title: "Real progress, saved per topic.",
    body: "Streak, accuracy, lessons completed, and topics mastered are all tracked automatically as you learn, visible any time on your dashboard.",
    preview: "stats",
  },
  {
    id: "challenges",
    kicker: "MONTHLY CHALLENGES",
    title: "Learning that's a little competitive.",
    body: "Earn points for completed lessons and quizzes, climb a real leaderboard, and see how you stack up against other learners each month.",
    preview: "leaderboard",
  },
];

const DIFFERENTIATORS = [
  {
    title: "Rebuilds around your last result",
    body: "Most platforms give everyone the same course. STRIDE rebuilds your next lesson around your last result.",
  },
  {
    title: "Understands, not just checks",
    body: "Written answers are read and evaluated by AI, not just matched against a fixed answer key.",
  },
  {
    title: "One system, every subject",
    body: "The same lesson-and-feedback loop works across AI, Blockchain, Web Development, and Mathematics, and is built to grow to more.",
  },
];

const FAQS = [
  {
    q: "What is STRIDE?",
    a: "STRIDE generates lessons for you based on what you already know, instead of giving everyone the same static course.",
  },
  {
    q: "How does AI personalize lessons?",
    a: "After you answer questions, AI evaluates your responses and identifies a specific weak concept. Your next lesson is generated to reinforce exactly that, before moving on.",
  },
  {
    q: "How do challenges work?",
    a: "Every month, completing lessons and quizzes earns you points on a shared leaderboard, so you can track your progress against other learners.",
  },
  {
    q: "Is my progress saved?",
    a: "Yes. Every topic you study is tracked separately, and your score, streak, accuracy, and weak concepts all persist across sessions.",
  },
  {
    q: "How do learning paths work?",
    a: "Each subject (like AI or Blockchain) is its own learning path with its own progress bar. STRIDE recommends what to study next based on where you're furthest behind.",
  },
];

export default function Landing() {
  return (
    <main className="min-h-screen bg-[#08090d] text-white">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-zinc-900 bg-[#08090d]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <StrideLogo variant="full" width={44} href="/" />

          <nav className="hidden items-center gap-1 md:flex">
            <a
              href="#how-it-works"
              className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white"
            >
              How it works
            </a>
            <a
              href="#learning-paths"
              className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white"
            >
              Learning paths
            </a>
            <a
              href="#challenges"
              className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white"
            >
              Challenges
            </a>
            <a
              href="#faq"
              className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white"
            >
              FAQ
            </a>
          </nav>

          <a
            href="/profile"
            className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-black transition hover:bg-cyan-300"
          >
            Start Learning
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden px-5 pt-20 pb-24 sm:px-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/4 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-3xl text-center">
          <StrideLogo variant="full" width={96} className="mx-auto mb-6" />

          <p className="text-sm font-bold uppercase tracking-[0.35em] text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-violet-400">
            The lesson changes when you do.
          </p>
          <div className="mx-auto mt-3 h-0.5 w-40 rounded-full bg-gradient-to-r from-cyan-400 to-violet-400" />

          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            Lessons built around
            <br className="hidden sm:block" /> what you actually got wrong.
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-zinc-400">
            STRIDE generates every lesson around what you already know and
            what you&rsquo;re still struggling with, so you never repeat what you
            understand, and never skip what you don&rsquo;t.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <a
              href="/profile"
              className="inline-flex items-center rounded-xl bg-cyan-400 px-6 py-3.5 text-sm font-bold text-black shadow-lg shadow-cyan-500/20 transition hover:-translate-y-0.5 hover:bg-cyan-300"
            >
              Start Learning →
            </a>
            <a
              href="#learning-paths"
              className="inline-flex items-center rounded-xl border border-zinc-700 bg-white/[0.03] px-6 py-3.5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-white/[0.06]"
            >
              Explore Learning Paths
            </a>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-6xl px-5 py-20 sm:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-400">
            How STRIDE works
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            The same loop, every time.
          </h2>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="rounded-3xl border border-zinc-800/80 bg-white/[0.03] p-6"
            >
              <span className="text-xs font-bold text-cyan-400">
                {item.step}
              </span>
              <h3 className="mt-3 text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Feature sections */}
      <section className="border-t border-zinc-900">
        <div className="mx-auto max-w-6xl divide-y divide-zinc-900 px-5 sm:px-8">
          {FEATURES.map((feature, index) => (
            <div
              key={feature.id}
              id={feature.id}
              className="grid items-center gap-8 py-16 lg:grid-cols-2"
            >
              <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-400">
                  {feature.kicker}
                </p>
                <h3 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                  {feature.title}
                </h3>
                <p className="mt-4 max-w-lg leading-7 text-zinc-400">
                  {feature.body}
                </p>
              </div>

              <div
                className={`relative flex h-52 flex-col justify-center overflow-hidden rounded-3xl border border-zinc-800/80 bg-gradient-to-br from-[#111827] via-[#0c111b] to-[#08090d] p-6 sm:h-64 ${
                  index % 2 === 1 ? "lg:order-1" : ""
                }`}
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
                <FeaturePreview kind={feature.preview} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Why STRIDE is different */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-400">
            Why STRIDE is different
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Not another static course.
          </h2>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {DIFFERENTIATORS.map((item) => (
            <div
              key={item.title}
              className="rounded-3xl border border-zinc-800/80 bg-white/[0.03] p-6"
            >
              <h3 className="text-lg font-semibold text-cyan-300">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {item.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <a
            href="/profile"
            className="inline-flex items-center rounded-xl bg-cyan-400 px-6 py-3.5 text-sm font-bold text-black shadow-lg shadow-cyan-500/20 transition hover:-translate-y-0.5 hover:bg-cyan-300"
          >
            Start Learning →
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer id="faq" className="border-t border-zinc-900">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-400">
                FAQ
              </p>
              <h2 className="mt-3 text-2xl font-bold tracking-tight">
                Common questions
              </h2>

              <div className="mt-6 divide-y divide-zinc-900">
                {FAQS.map((faq) => (
                  <details key={faq.q} className="group py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-zinc-200">
                      {faq.q}
                      <span className="ml-4 text-zinc-500 transition group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="mt-3 text-sm leading-6 text-zinc-400">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Product
                </p>
                <ul className="mt-4 space-y-3 text-sm text-zinc-400">
                  <li>
                    <a href="#how-it-works" className="hover:text-white">
                      How it works
                    </a>
                  </li>
                  <li>
                    <a href="#learning-paths" className="hover:text-white">
                      Learning Paths
                    </a>
                  </li>
                  <li>
                    <a href="#challenges" className="hover:text-white">
                      Challenges
                    </a>
                  </li>
                  <li>
                    <a href="#faq" className="hover:text-white">
                      FAQ
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Company
                </p>
                <ul className="mt-4 space-y-3 text-sm text-zinc-400">
                  <li>
                    <a href="#how-it-works" className="hover:text-white">
                      What is STRIDE?
                    </a>
                  </li>
                  <li>
                    <a href="mailto:hello@stride.app" className="hover:text-white">
                      Contact
                    </a>
                  </li>
                  <li>
                    <a href="/privacy" className="hover:text-white">
                      Privacy
                    </a>
                  </li>
                  <li>
                    <a href="/terms" className="hover:text-white">
                      Terms
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-zinc-900 pt-8 sm:flex-row">
            <StrideLogo variant="horizontal" width={110} />
            <p className="text-xs text-zinc-600">
              Every lesson reflects your last result.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}

function FeaturePreview({ kind }: { kind: string }) {
  if (kind === "weak-concept") {
    return (
      <div className="relative rounded-2xl border border-cyan-500/20 bg-cyan-950/20 p-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
          Your next step
        </p>
        <p className="mt-1.5 text-base font-bold text-cyan-300">
          Master Backpropagation
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Identified as a weak concept
        </p>
      </div>
    );
  }

  if (kind === "concept-scores") {
    const rows = [
      { label: "Backpropagation", value: 40 },
      { label: "Chain rule", value: 65 },
      { label: "Gradient descent", value: 85 },
    ];

    return (
      <div className="relative space-y-3">
        {rows.map((row) => (
          <div key={row.label}>
            <div className="mb-1 flex justify-between text-xs text-zinc-400">
              <span>{row.label}</span>
              <span>{row.value}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-cyan-400"
                style={{ width: `${row.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (kind === "stats") {
    const stats = [
      { label: "Streak", value: "6", suffix: "days" },
      { label: "Accuracy", value: "82", suffix: "%" },
      { label: "Lessons", value: "14", suffix: "" },
      { label: "Mastered", value: "3", suffix: "" },
    ];

    return (
      <div className="relative grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-zinc-800 bg-white/[0.03] px-3 py-2.5"
          >
            <p className="text-[10px] uppercase tracking-wide text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-1 text-lg font-bold text-white">
              {stat.value}
              <span className="ml-0.5 text-xs font-medium text-zinc-500">
                {stat.suffix}
              </span>
            </p>
          </div>
        ))}
      </div>
    );
  }

  const ranks = [
    { rank: 1, name: "Alex", points: 240 },
    { rank: 2, name: "You", points: 210 },
    { rank: 3, name: "Sam", points: 180 },
  ];

  return (
    <div className="relative space-y-2">
      {ranks.map((entry) => (
        <div
          key={entry.rank}
          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm ${
            entry.name === "You"
              ? "border-cyan-400/40 bg-cyan-400/[0.06]"
              : "border-zinc-800 bg-white/[0.02]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                entry.rank === 1
                  ? "bg-amber-400/20 text-amber-300"
                  : "bg-white/5 text-white/40"
              }`}
            >
              {entry.rank}
            </span>
            <span className="font-medium">{entry.name}</span>
          </div>
          <span className="text-cyan-300">{entry.points} pts</span>
        </div>
      ))}
    </div>
  );
}
