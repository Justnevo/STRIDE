import StrideLogo from "../../components/brand/StrideLogo";

export const metadata = {
  title: "Privacy - STRIDE",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#08090d] text-zinc-100">
      <div className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
        <header className="flex items-center justify-between">
          <a
            href="/"
            className="text-sm font-medium text-zinc-500 transition hover:text-white"
          >
            ← Back
          </a>
          <StrideLogo width={120} />
        </header>

        <h1 className="mt-10 text-3xl font-bold tracking-tight">Privacy</h1>
        <p className="mt-2 text-sm text-zinc-500">Last updated August 2026</p>

        <div className="mt-8 space-y-8 text-sm leading-7 text-zinc-400">
          <section>
            <h2 className="text-base font-semibold text-zinc-100">
              What we store
            </h2>
            <p className="mt-2">
              When you create a profile, we store your name and email
              address. As you use STRIDE, we store your quiz answers,
              scores, which topics you&rsquo;ve studied, and what you&rsquo;ve
              struggled with. This is what lets STRIDE build lessons around
              your actual progress instead of starting over every time.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-zinc-100">
              How your answers are used
            </h2>
            <p className="mt-2">
              Your written answers are sent to an AI service to be checked
              and scored. They are used only to give you feedback and to
              decide what your next lesson should focus on. They are not
              used to train any AI model, and they are not shown to other
              users.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-zinc-100">
              What we don&rsquo;t do
            </h2>
            <p className="mt-2">
              We don&rsquo;t sell your data. We don&rsquo;t share it with advertisers.
              We don&rsquo;t show your name or email to other learners. The only
              thing other users can see about you is your position and
              points on the monthly challenge leaderboard.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-zinc-100">
              Deleting your data
            </h2>
            <p className="mt-2">
              This is a student hackathon project, so there isn&rsquo;t yet a
              self-service &ldquo;delete my account&rdquo; button. If you&rsquo;d like your
              data removed, reach out through the contact link in the
              footer and it will be deleted manually.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-zinc-100">
              Changes
            </h2>
            <p className="mt-2">
              If this policy changes, the date at the top of this page will
              be updated.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
