import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { Client } from "pg";

function createDbClient() {
  return new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false,
    },
  });
}

export async function GET(request: Request) {
  const db = createDbClient();

  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId")?.trim();

    if (!userId) {
      return NextResponse.json({
        history: [],
      });
    }

    await db.connect();

    const result = await db.query(
      `
      SELECT
        id,
        "userId",
        category,
        topic,
        difficulty,
        score,
        "weakConcept",
        strength,
        "lessonTitle",
        "lessonId",
        "createdAt"
      FROM "LearningHistory"
      WHERE "userId" = $1
      ORDER BY "createdAt" DESC
      `,
      [userId],
    );

    return NextResponse.json({
      history: result.rows,
    });
  } catch (error) {
    console.error("Learning history GET error:", error);

    return NextResponse.json(
      {
        error: "Failed to load learning history.",
      },
      { status: 500 },
    );
  } finally {
    await db.end().catch(() => {});
  }
}

export async function POST(request: Request) {
  const db = createDbClient();

  try {
    const body = await request.json();

    const userId = String(body.userId ?? "").trim();
    const category = String(body.category ?? "").trim();
    const topic = String(body.topic ?? "").trim();
    const difficulty = String(body.difficulty ?? "beginner").trim();
    const score = Math.max(
      0,
      Math.min(100, Number(body.score) || 0),
    );
    const weakConcept = String(body.weakConcept ?? "").trim();
    const strength = String(body.strength ?? "").trim();
    const lessonTitle = String(body.lessonTitle ?? "").trim();
    const lessonId = String(body.lessonId ?? "").trim();

    if (!userId || !category || !topic) {
      return NextResponse.json(
        {
          error: "userId, category and topic are required.",
        },
        { status: 400 },
      );
    }

    await db.connect();

    const result = await db.query(
      `
      INSERT INTO "LearningHistory" (
        id,
        "userId",
        category,
        topic,
        difficulty,
        score,
        "weakConcept",
        strength,
        "lessonTitle",
        "lessonId"
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING *
      `,
      [
        randomUUID(),
        userId,
        category,
        topic,
        difficulty || "beginner",
        score,
        weakConcept || null,
        strength || null,
        lessonTitle || null,
        lessonId || null,
      ],
    );

    return NextResponse.json({
      success: true,
      history: result.rows[0],
    });
  } catch (error) {
    console.error("Learning history POST error:", error);

    return NextResponse.json(
      {
        error: "Failed to save learning history.",
      },
      { status: 500 },
    );
  } finally {
    await db.end().catch(() => {});
  }
}
