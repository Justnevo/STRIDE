"use client";

import { FormEvent, useState } from "react";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail) return;

    localStorage.setItem(
      "stride_profile",
      JSON.stringify({
        name: trimmedName,
        email: trimmedEmail,
      }),
    );

    window.location.href = "/";
  }

  return (
    <main className="min-h-screen bg-[#08090d] text-white">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-bold tracking-tight">
            stride<span className="text-cyan-400">.</span>
          </h1>

          <p className="mt-3 text-sm text-zinc-500">
            Your personalized learning journey starts here.
          </p>
        </div>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Create your profile
          </p>

          <h2 className="mt-3 text-2xl font-bold">
            Let&apos;s get started.
          </h2>

          <p className="mt-2 text-sm leading-6 text-zinc-500">
            Tell us a little about yourself so STRIDE can personalize your
            learning experience.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Your name
              </label>

              <input
                id="name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter your name"
                autoComplete="name"
                required
                className="w-full rounded-xl border border-zinc-800 bg-[#08090d] px-4 py-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-cyan-500"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Email
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                className="w-full rounded-xl border border-zinc-800 bg-[#08090d] px-4 py-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-cyan-500"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-cyan-400 px-5 py-4 font-semibold text-zinc-950 transition hover:bg-cyan-300"
            >
              Create My Profile →
            </button>
          </form>
        </section>

        <p className="mt-6 text-center text-xs text-zinc-600">
          STRIDE • Learn at your pace. Keep moving.
        </p>
      </div>
    </main>
  );
}
