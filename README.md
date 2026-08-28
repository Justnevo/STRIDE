# STRIDE

STRIDE is a website that teaches you things using AI. It picks lessons based on what you already know, not the same lesson for everyone.

## How it works, in plain words

1. You pick a topic. For example: AI, Blockchain, Web Development, or Math.
2. The AI writes a lesson for you, right then. It is not a lesson someone wrote ahead of time and saved in a file.
3. You answer some questions about the lesson.
4. The AI checks your answers, even if you typed a full sentence instead of picking A, B, C, or D.
5. The AI tells you what you got right and what you are still confused about.
6. Next time you open a lesson on that same topic, it focuses on the thing you were confused about.
7. Your progress is saved, so you can see how you are doing over time.
8. There is also a monthly challenge where you earn points and see how you rank against other people.

That is the whole idea: learn something, get checked, find out what you're weak on, and the next lesson fixes that weak spot.

## What is actually in this project

- **Next.js**, **React**, and **TypeScript** for the website itself.
- **PostgreSQL** as the database. It stores your name, your progress, your quiz history, and your challenge points.
- **OpenRouter** to talk to the AI. This is what writes your lessons and checks your answers. If the AI service has a problem, the app can automatically try a second backup key so it still works.
- **Tailwind CSS** for styling.
- **Nodemailer** to send a verification code to your email when you sign up. If email is not set up, the app just shows you the code on screen instead, so you can still use it.
- The app is hosted on **Vercel**.

## What each folder does

```
app/
  page.tsx            -> The main page. Shows a landing page if you have no
                          profile yet, or your dashboard if you do.
  lesson/             -> Where a lesson is generated and where you answer it
  quiz/               -> A quiz you can take
  challenge/          -> The monthly challenge and leaderboard
  personalized/       -> Shows a lesson built around your weakest topic
  profile/            -> Where you create your account and verify your email
  api/
    generate/         -> Asks the AI to write a lesson
    evaluate/         -> Asks the AI to check your answer
    profile/          -> Creates your account, checks your verification code
    progress/         -> Saves and loads how far you've gotten in each topic
    learning-history/ -> Keeps a record of every lesson you've completed
    challenge/        -> Handles joining the challenge and counting points
    setup/            -> Sets up the database tables. You run this once.
components/
  brand/              -> The STRIDE logo and icon, used across the app
  marketing/          -> The landing page shown to people who haven't signed up
lib/
  ai.ts               -> The code that actually talks to the AI, including
                          retrying if something goes wrong
  db.ts               -> Connects to the database
```

## Running it on your own computer

Install everything first:

```bash
npm install
```

Make a file called `.env.local` and put this inside it, filled in with your own values:

```
DATABASE_URL=your_postgres_connection_string
OPENROUTER_API_KEY=your_openrouter_key
OPENROUTER_API_KEY_2=a_second_key_as_backup_if_you_have_one

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

You can leave the `SMTP_` lines empty. If you do, the app will just show your verification code on the screen instead of emailing it, so everything still works.

Then start it:

```bash
npm run dev
```

The very first time, open this page once in your browser to create the database tables:

```
/api/setup
```

After that, go to `/profile` and create an account to start using the app.
