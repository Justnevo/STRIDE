"use client";

import StrideLogo from "../../components/brand/StrideLogo";

import { useEffect, useState } from "react";

type UserProfile = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  createdAt: string;
};

export default function ProfilePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [code, setCode] = useState("");
  const [step, setStep] = useState<"profile" | "verify" | "done">("profile");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [developmentCode, setDevelopmentCode] = useState("");

  const [stats, setStats] = useState({
    streak: 0,
    accuracy: 0,
    lessons: 0,
    mastered: 0,
  });

  useEffect(() => {
    const stored = localStorage.getItem("stride_profile");

    if (!stored) return;

    try {
      const saved = JSON.parse(stored) as UserProfile;

      if (saved?.email) {
        setProfile(saved);

        if (saved.emailVerified) {
          setStep("done");

          if (saved.id) {
            fetch(`/api/stats?userId=${encodeURIComponent(saved.id)}`)
              .then((res) => (res.ok ? res.json() : null))
              .then((data) => {
                if (data) {
                  setStats({
                    streak: Number(data.streak ?? 0),
                    accuracy: Number(data.accuracy ?? 0),
                    lessons: Number(data.lessons ?? 0),
                    mastered: Number(data.mastered ?? 0),
                  });
                }
              })
              .catch(() => {
                // Non-fatal — the journey section just shows zeros.
              });
          }
        } else {
          setStep("verify");
        }
      }
    } catch {
      localStorage.removeItem("stride_profile");
    }
  }, []);

  async function createProfile() {
    setError("");
    setMessage("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail) {
      setError("Please enter your name and email.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to create profile.");
      }

      if (!data.user) {
        throw new Error("No user was returned.");
      }

      setProfile(data.user);

      localStorage.setItem(
        "stride_profile",
        JSON.stringify(data.user),
      );

      if (data.verified) {
        setStep("done");
        setMessage("Your email is already verified.");
      } else {
        setStep("verify");

        setMessage(
          data.message || "Enter the verification code sent to your email.",
        );

        if (data.developmentCode) {
          setDevelopmentCode(data.developmentCode);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create profile.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function verifyEmail() {
    setError("");
    setMessage("");

    if (!profile) {
      setError("Your profile could not be found.");
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit verification code.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: profile.id,
          code,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.verified) {
        throw new Error(
          data.error || "Invalid or expired verification code.",
        );
      }

      const verifiedProfile = data.user as UserProfile;

      setProfile(verifiedProfile);
      setStep("done");
      setCode("");

      localStorage.setItem(
        "stride_profile",
        JSON.stringify(verifiedProfile),
      );

      setMessage("Email verified successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify email.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function resendCode() {
    if (!profile) return;

    setError("");
    setMessage("");
    setDevelopmentCode("");
    setLoading(true);

    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: profile.name,
          email: profile.email,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to resend code.");
      }

      setMessage(
        data.message || "A new verification code has been created.",
      );

      if (data.developmentCode) {
        setDevelopmentCode(data.developmentCode);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resend code.",
      );
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("stride_profile");

    setProfile(null);
    setName("");
    setEmail("");
    setCode("");
    setDevelopmentCode("");
    setMessage("");
    setError("");
    setStep("profile");
  }

  if (step === "done" && profile) {
    const initial =
      profile.name.trim().charAt(0).toUpperCase() || "S";

    return (
      <main className="min-h-screen bg-[#08090d] text-white">
        <div className="mx-auto max-w-3xl px-5 pb-28 pt-6 sm:px-8">

          <header className="sticky top-4 z-40 flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-[#0d1119]/90 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-5">
            <a
              href="/"
              className="text-sm font-medium text-zinc-500 transition hover:text-white"
            >
              ← Dashboard
            </a>

            <StrideLogo width={120} />
          </header>

          <section className="mt-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Your profile
            </p>

            <div className="mt-5 flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-2xl font-bold text-cyan-300">
                {initial}
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-3xl font-bold tracking-tight">
                  {profile.name}
                </h1>

                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <p className="text-sm text-zinc-500">
                    {profile.email}
                  </p>

                  <span className="rounded-full bg-cyan-400/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-cyan-300">
                    ✓ Verified
                  </span>
                </div>
              </div>
            </div>
          </section>

          {message && (
            <div className="mt-6 rounded-2xl border border-cyan-500/20 bg-cyan-400/5 px-5 py-4 text-sm text-cyan-300">
              {message}
            </div>
          )}

          <section className="mt-10">
            <div className="rounded-3xl border border-zinc-800/80 bg-white/[0.03] p-6 sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                Your stats
              </p>

              <h2 className="mt-2 text-2xl font-bold">
                Here&rsquo;s how you&rsquo;re doing.
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-500">
                Your verified account can now keep your learning progress,
                streaks and challenge history connected to your profile.
              </p>

              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <ProfileStat
                  label="Streak"
                  value={String(stats.streak)}
                  suffix="days"
                />

                <ProfileStat
                  label="Lessons"
                  value={String(stats.lessons)}
                  suffix=""
                />

                <ProfileStat
                  label="Accuracy"
                  value={String(stats.accuracy)}
                  suffix="%"
                />

                <ProfileStat
                  label="Mastered"
                  value={String(stats.mastered)}
                  suffix=""
                />
              </div>
            </div>
          </section>

          <section className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-zinc-800/80 bg-white/[0.03] p-6">
              <span className="text-2xl">🔥</span>

              <h3 className="mt-4 text-lg font-bold">
                Learning streak
              </h3>

              <p className="mt-2 text-sm leading-6 text-zinc-500">
                Complete lessons regularly to build your learning streak.
              </p>

              <a
                href="/lesson"
                className="mt-5 inline-flex text-sm font-semibold text-cyan-300 transition hover:text-cyan-200"
              >
                Continue learning →
              </a>
            </div>

            <div className="rounded-3xl border border-zinc-800/80 bg-white/[0.03] p-6">
              <span className="text-2xl">🏆</span>

              <h3 className="mt-4 text-lg font-bold">
                Monthly challenge
              </h3>

              <p className="mt-2 text-sm leading-6 text-zinc-500">
                Track your learning challenge and compete with other learners.
              </p>

              <a
                href="/challenge"
                className="mt-5 inline-flex text-sm font-semibold text-cyan-300 transition hover:text-cyan-200"
              >
                View challenge →
              </a>
            </div>
          </section>

          <button
            onClick={logout}
            className="mt-6 w-full rounded-2xl border border-zinc-800/80 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-zinc-400 transition hover:border-red-500/40 hover:text-red-300"
          >
            Sign out
          </button>

          <BottomNav initial={initial} />
        </div>
      </main>
    );
  }

  if (step === "verify" && profile) {
    return (
      <main className="min-h-screen bg-[#08090d] text-white">
        <div className="mx-auto flex min-h-screen max-w-md flex-col px-5 pb-12 pt-6 sm:px-8">

          <header className="sticky top-4 z-40 flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-[#0d1119]/90 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-5">
            <a
              href="/"
              className="text-sm font-medium text-zinc-500 transition hover:text-white"
            >
              ← Back
            </a>

            <StrideLogo width={120} />
          </header>

          <section className="mt-20">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-xl text-cyan-300">
              ✓
            </div>

            <p className="mt-8 text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Verify your email
            </p>

            <h1 className="mt-3 text-4xl font-bold tracking-tight">
              Check your inbox.
            </h1>

            <p className="mt-4 leading-7 text-zinc-500">
              We sent a 6-digit verification code to:
            </p>

            <p className="mt-2 break-all font-semibold text-white">
              {profile.email}
            </p>
          </section>

          <section className="mt-8 rounded-3xl border border-zinc-800/80 bg-white/[0.03] p-6">
            <label
              htmlFor="verification-code"
              className="text-sm font-medium text-zinc-300"
            >
              Verification code
            </label>

            <input
              id="verification-code"
              value={code}
              onChange={(event) =>
                setCode(
                  event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 6),
                )
              }
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              className="mt-3 w-full rounded-2xl border border-zinc-700 bg-[#08090d] px-4 py-4 text-center text-3xl font-bold tracking-[0.4em] text-white outline-none transition placeholder:text-zinc-700 focus:border-cyan-400"
            />

            {error && (
              <p className="mt-4 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-300">
                {error}
              </p>
            )}

            {message && (
              <p className="mt-4 rounded-xl border border-cyan-500/20 bg-cyan-400/5 px-4 py-3 text-sm text-cyan-300">
                {message}
              </p>
            )}

            {developmentCode && (
              <div className="mt-4 rounded-xl border border-yellow-500/20 bg-yellow-500/5 px-4 py-3">
                <p className="text-xs text-yellow-500">
                  Development mode
                </p>

                <p className="mt-1 font-mono text-lg font-bold tracking-widest text-yellow-300">
                  {developmentCode}
                </p>
              </div>
            )}

            <button
              onClick={verifyEmail}
              disabled={loading || code.length !== 6}
              className="mt-6 w-full rounded-2xl bg-cyan-400 px-5 py-4 font-bold text-black transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Verifying..." : "Verify email"}
            </button>

            <button
              onClick={resendCode}
              disabled={loading}
              className="mt-4 w-full rounded-2xl border border-zinc-700 px-5 py-4 text-sm font-semibold text-zinc-300 transition hover:border-cyan-500 hover:text-white disabled:opacity-40"
            >
              Send a new code
            </button>
          </section>

          <button
            onClick={logout}
            className="mt-6 text-center text-sm text-zinc-600 transition hover:text-zinc-300"
          >
            Use a different email
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#08090d] text-white">
      <div className="mx-auto max-w-md px-5 pb-16 pt-6 sm:px-8">

        <header className="sticky top-4 z-40 flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-[#0d1119]/90 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-5">
          <a
            href="/"
            className="text-sm font-medium text-zinc-500 transition hover:text-white"
          >
            ← Back
          </a>

          <StrideLogo variant="full" width={64} />
        </header>

        <section className="mt-16">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-xl font-bold text-cyan-300">
            S
          </div>

          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Welcome to Stride
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight">
            Create your learning profile.
          </h1>

          <p className="mt-4 leading-7 text-zinc-500">
            Your verified email lets Stride keep your progress connected to
            your account.
          </p>
        </section>

        <section className="mt-8 space-y-5 rounded-3xl border border-zinc-800/80 bg-white/[0.03] p-6 sm:p-7">

          <div>
            <label
              htmlFor="name"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Your name
            </label>

            <input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Nevo"
              autoComplete="name"
              className="w-full rounded-2xl border border-zinc-700 bg-[#08090d] px-4 py-3.5 text-white outline-none transition placeholder:text-zinc-700 focus:border-cyan-400"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Email address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full rounded-2xl border border-zinc-700 bg-[#08090d] px-4 py-3.5 text-white outline-none transition placeholder:text-zinc-700 focus:border-cyan-400"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-300">
              {error}
            </p>
          )}

          {message && (
            <p className="rounded-xl border border-cyan-500/20 bg-cyan-400/5 px-4 py-3 text-sm text-cyan-300">
              {message}
            </p>
          )}

          <button
            onClick={createProfile}
            disabled={loading}
            className="w-full rounded-2xl bg-cyan-400 px-5 py-4 font-bold text-black transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "Creating profile..." : "Create profile"}
          </button>

          <p className="text-center text-xs leading-5 text-zinc-600">
            We&rsquo;ll send a verification code to your email.
          </p>
        </section>

        <footer className="mt-10 pb-6 text-center text-xs text-zinc-600">
          Every lesson reflects your last result.
        </footer>
      </div>
    </main>
  );
}

function ProfileStat({
  label,
  value,
  suffix,
}: {
  label: string;
  value: string;
  suffix: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-[#08090d] p-4">
      <p className="text-xs text-zinc-500">{label}</p>

      <p className="mt-2 text-2xl font-bold">
        {value}

        {suffix && (
          <span className="ml-1 text-xs font-medium text-zinc-500">
            {suffix}
          </span>
        )}
      </p>
    </div>
  );
}

function BottomNav({
  initial,
}: {
  initial: string;
}) {
  return (
    <nav className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-around rounded-2xl border border-zinc-800 bg-[#0d0f14]/95 px-3 py-3 shadow-2xl backdrop-blur">
      <NavItem href="/" label="Home" icon="⌂" />

      <NavItem href="/lesson" label="Learn" icon="◈" />

      <NavItem href="/challenge" label="Challenge" icon="🏆" />

      <NavItem
        href="/profile"
        label="Profile"
        icon={initial}
        active
      />
    </nav>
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
      <span className="text-base">{icon}</span>
      {label}
    </a>
  );
}
