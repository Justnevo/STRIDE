# stride.

An AI-powered personalized learning platform. STRIDE doesn't just hand you lessons — it watches how you perform, figures out exactly what you're weak on, and generates your next lesson to specifically target that gap.

## The problem

Most online learning is one-size-fits-all: static lesson banks, generic quizzes, no real feedback on *why* you got something wrong. Learners plateau because the material doesn't adapt to them.

## What STRIDE does

1. **Pick a topic** — AI, Blockchain, Web Development, or Mathematics.
2. **AI generates a lesson** on the fly for that topic, tailored to your current score and previously identified weak concept — not a static, pre-written lesson bank.
3. **Answer questions** — multiple choice or written answers.
4. **AI evaluates your answers**, including free-text responses, and identifies a specific strength and a specific weak concept (e.g. not just "you're bad at neural networks," but "you specifically struggle with backpropagation").
5. **Progress is saved per topic**, and the next lesson you generate for that topic is built to reinforce whatever you're weakest on.
6. **Compete** in a monthly challenge and leaderboard alongside your personal learning path.

The core loop:

```
Lesson → Answer → AI Evaluation → Weak Concept Identified → Next Lesson Adapts → Repeat
```

## Tech stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **PostgreSQL** for user profiles, progress, and learning history
- **OpenRouter** for AI lesson generation and answer evaluation, with automatic fallback between two API keys if one is rate-limited or fails
- **Tailwind CSS**
- **Nodemailer** for email verification (falls back to an in-response development code when SMTP isn't configured, so the app is fully testable without email setup)
- Deployed on **Vercel**

## Project structure

```
app/
  page.tsx            -> Dashboard: topic selection, progress, continue-learning
  lesson/             -> AI-generated lesson + question flow
  quiz/               -> Quiz mode
  challenge/          -> Monthly challenge + leaderboard
  personalized/       -> Learning-path / mastery overview
  profile/            -> Profile creation + email verification
  api/
    generate/         -> AI lesson generation (OpenRouter)
    evaluate/         -> AI answer evaluation (OpenRouter)
    profile/          -> User creation + verification
    progress/         -> Per-topic progress read/write
    learning-history/ -> Long-term learning record
    challenge/        -> Challenge participation + scoring
    setup/            -> One-time DB schema initialization
    demo-seed/        -> Optional: seed realistic demo progress for showcasing
lib/
  ai.ts               -> Shared OpenRouter client: timeout handling,
                          malformed-JSON retry, and multi-key fallback
  db.ts               -> Postgres connection pool
```

## Running it locally

```bash
npm install
```

Create a `.env.local` with:

```
DATABASE_URL=postgresql://user:password@host:5432/dbname
OPENROUTER_API_KEY=your_key
OPENROUTER_API_KEY_2=optional_fallback_key

# Optional -- omit to use development verification codes instead
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

Then:

```bash
npm run dev
```

Visit `/api/setup` once to create the database tables, then use the app normally starting from `/profile`.

## Notes on the AI layer

- Lesson generation and evaluation both go through `lib/ai.ts`, which handles request timeouts, retries malformed JSON responses from the model, and automatically falls back to a second API key if the first one is rate-limited or rejected -- so a single provider hiccup doesn't take down the whole app.
- If `SMTP_*` variables aren't set, profile creation still works end-to-end -- the verification code is returned directly in the API response instead of emailed, which keeps local development and demoing frictionless.
