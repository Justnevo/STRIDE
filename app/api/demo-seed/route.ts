import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

/**
 * Populates realistic Progress + LearningHistory rows for an existing
 * user so the dashboard/personalized page show a believable learning
 * history for a demo recording — without spending real OpenRouter calls
 * or requiring you to grind through actual lessons first.
 *
 * This is a demo-only convenience tool. It does not touch AI generation,
 * auth, or anything else — it just writes plausible rows into tables
 * that already exist. Safe to run multiple times (it replaces the same
 * demo rows rather than duplicating them).
 *
 * Usage: POST /api/demo-seed  with body { "userId": "<your real userId>" }
 */

const DEMO_ROWS = [
  {
    category: "Artificial Intelligence",
    topic: "Neural Networks",
    progress: 80,
    score: 58,
    weakConcept: "Backpropagation",
    difficulty: "beginner",
    strength: "Understands the basic structure of a neural network.",
    lessonTitle: "Understanding Backpropagation in Neural Networks",
  },
  {
    category: "Blockchain",
    topic: "Proof of Stake",
    progress: 60,
    score: 71,
    weakConcept: "Validator slashing conditions",
    difficulty: "beginner",
    strength: "Understands why Proof of Stake avoids energy-heavy mining.",
    lessonTitle: "How Validators Secure a Proof of Stake Network",
  },
  {
    category: "Web Development",
    topic: "React Fundamentals",
    progress: 40,
    score: 45,
    weakConcept: "useEffect dependency arrays",
    difficulty: "beginner",
    strength: "Comfortable with basic component structure and props.",
    lessonTitle: "Managing Side Effects with useEffect",
  },
];

async function seedForUser(userId: string) {
  const userCheck = await pool.query(
    `SELECT id FROM "User" WHERE id = $1 LIMIT 1`,
    [userId],
  );

  if (userCheck.rows.length === 0) {
    return { ok: false as const, status: 404, error: "No user found." };
  }

  for (const row of DEMO_ROWS) {
    const existing = await pool.query(
      `SELECT id FROM "Progress"
       WHERE "userId" = $1 AND topic = $2
       LIMIT 1`,
      [userId, row.topic],
    );

    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE "Progress"
         SET category = $1, progress = $2, score = $3, "weakConcept" = $4, "updatedAt" = NOW()
         WHERE id = $5`,
        [row.category, row.progress, row.score, row.weakConcept, existing.rows[0].id],
      );
    } else {
      await pool.query(
        `INSERT INTO "Progress"
          (id, "userId", topic, category, progress, score, "weakConcept", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [
          crypto.randomUUID(),
          userId,
          row.topic,
          row.category,
          row.progress,
          row.score,
          row.weakConcept,
        ],
      );
    }

    await pool.query(
      `INSERT INTO "LearningHistory"
        (id, "userId", category, topic, difficulty, score, "weakConcept", strength, "lessonTitle", "lessonId", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())`,
      [
        crypto.randomUUID(),
        userId,
        row.category,
        row.topic,
        row.difficulty,
        row.score,
        row.weakConcept,
        row.strength,
        row.lessonTitle,
        crypto.randomUUID(),
      ],
    );
  }

  return { ok: true as const };
}

async function clearForUser(userId: string) {
  const topics = DEMO_ROWS.map((row) => row.topic);

  await pool.query(
    `DELETE FROM "Progress" WHERE "userId" = $1 AND topic = ANY($2)`,
    [userId, topics],
  );

  await pool.query(
    `DELETE FROM "LearningHistory" WHERE "userId" = $1 AND topic = ANY($2)`,
    [userId, topics],
  );

  return { ok: true as const };
}

// GET /api/demo-seed?email=you@example.com          → seed demo data
// GET /api/demo-seed?email=you@example.com&clear=1   → remove demo data
// Phone-friendly: just visit the URL in a browser, no request body needed.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email")?.trim().toLowerCase();
    const shouldClear = searchParams.get("clear") === "1";

    if (!email) {
      return NextResponse.json(
        { error: "Add ?email=your@email.com to the URL." },
        { status: 400 },
      );
    }

    const userResult = await pool.query(
      `SELECT id FROM "User" WHERE email = $1 LIMIT 1`,
      [email],
    );

    if (userResult.rows.length === 0) {
      return NextResponse.json(
        { error: "No user found with that email. Create a profile first." },
        { status: 404 },
      );
    }

    if (shouldClear) {
      await clearForUser(userResult.rows[0].id);

      return NextResponse.json({
        success: true,
        message: "Demo data removed for this account.",
      });
    }

    const result = await seedForUser(userResult.rows[0].id);

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      success: true,
      message: `Seeded demo progress for ${DEMO_ROWS.length} topics.`,
    });
  } catch (error) {
    console.error("Demo seed error:", error);

    return NextResponse.json(
      { error: "Failed to seed demo data." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = String(body.userId ?? "").trim();

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required." },
        { status: 400 },
      );
    }

    const result = await seedForUser(userId);

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      success: true,
      message: `Seeded demo progress for ${DEMO_ROWS.length} topics.`,
    });
  } catch (error) {
    console.error("Demo seed error:", error);

    return NextResponse.json(
      { error: "Failed to seed demo data." },
      { status: 500 },
    );
  }
}
