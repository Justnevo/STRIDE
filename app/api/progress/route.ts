import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId")?.trim();

    if (!userId) {
      return NextResponse.json({
        progress: [],
      });
    }

    const result = await pool.query(
      `
      SELECT
        id,
        "userId",
        topic,
        category,
        progress,
        score,
        "weakConcept",
        "lastLessonId",
        "updatedAt"
      FROM "Progress"
      WHERE "userId" = $1
      ORDER BY "updatedAt" DESC
      `,
      [userId],
    );

    return NextResponse.json({
      progress: result.rows,
    });
  } catch (error) {
    console.error("Progress GET error:", error);

    return NextResponse.json(
      {
        error: "Unable to load progress.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const userId = String(body.userId ?? "").trim();
    const topic = String(body.topic ?? "").trim();
    const category = String(body.category ?? "").trim();

    const progress = Math.max(
      0,
      Math.min(100, Number(body.progress ?? 0)),
    );

    const score = Math.max(
      0,
      Math.min(100, Number(body.score ?? progress)),
    );

    const weakConcept = String(body.weakConcept ?? "").trim();

    const lastLessonId = String(
      body.lastLessonId ?? "",
    ).trim();

    if (!userId || !topic) {
      return NextResponse.json(
        {
          error: "userId and topic are required.",
        },
        { status: 400 },
      );
    }

    // Find the current progress record for this user/topic.
    const existing = await pool.query(
      `
      SELECT
        id
      FROM "Progress"
      WHERE "userId" = $1
        AND topic = $2
      ORDER BY "updatedAt" DESC
      LIMIT 1
      `,
      [userId, topic],
    );

    let result;

    if (existing.rows.length > 0) {
      // --------------------------------------------------
      // UPDATE existing topic progress
      // --------------------------------------------------

      result = await pool.query(
        `
        UPDATE "Progress"
        SET
          category = $1,
          progress = $2,
          score = $3,
          "weakConcept" = $4,
          "lastLessonId" = $5,
          "updatedAt" = NOW()
        WHERE id = $6
        RETURNING *
        `,
        [
          category || null,
          progress,
          score,
          weakConcept || null,
          lastLessonId || null,
          existing.rows[0].id,
        ],
      );
    } else {
      // --------------------------------------------------
      // CREATE first progress record for this topic
      // --------------------------------------------------

      result = await pool.query(
        `
        INSERT INTO "Progress" (
          id,
          "userId",
          topic,
          category,
          progress,
          score,
          "weakConcept",
          "lastLessonId"
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
        `,
        [
          crypto.randomUUID(),
          userId,
          topic,
          category || null,
          progress,
          score,
          weakConcept || null,
          lastLessonId || null,
        ],
      );
    }

    return NextResponse.json({
      success: true,
      progress: result.rows[0],
    });
  } catch (error) {
    console.error("Progress POST error:", error);

    return NextResponse.json(
      {
        error: "Unable to save progress.",
      },
      { status: 500 },
    );
  }
}
