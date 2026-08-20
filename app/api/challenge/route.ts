import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

function getMonthRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0,
    23,
    59,
    59,
    999,
  );

  return { start, end };
}

function challengeTitle(date = new Date()) {
  return (
    date.toLocaleString("en-US", {
      month: "long",
      year: "numeric",
    }) + " Challenge"
  );
}

async function getOrCreateMonthlyChallenge() {
  const { start, end } = getMonthRange();

  const existing = await pool.query(
    `SELECT *
     FROM "Challenge"
     WHERE "startDate" = $1
     LIMIT 1`,
    [start],
  );

  if (existing.rows.length > 0) {
    return existing.rows[0];
  }

  const result = await pool.query(
    `INSERT INTO "Challenge"
      (id, title, category, "startDate", "endDate", status)
     VALUES ($1, $2, $3, $4, $5, 'active')
     RETURNING *`,
    [
      crypto.randomUUID(),
      challengeTitle(),
      "Artificial Intelligence",
      start,
      end,
    ],
  );

  return result.rows[0];
}

function calculateActivity(type: string, score = 0) {
  switch (type) {
    case "lesson_completed":
      return {
        points: 10,
        lessonDelta: 1,
        quizDelta: 0,
        quizScoreDelta: 0,
        aiScoreDelta: 0,
      };

    case "quiz_passed": {
      const safeScore = Math.max(0, Math.min(100, Number(score) || 0));

      return {
        // Base participation points + performance points.
        points: 20 + Math.round(safeScore / 10),
        lessonDelta: 0,
        quizDelta: 1,
        quizScoreDelta: safeScore,
        aiScoreDelta: 0,
      };
    }

    case "ai_evaluation": {
      const safeAiScore = Math.max(0, Math.min(100, Number(score) || 0));

      return {
        points: Math.round(safeAiScore / 5),
        lessonDelta: 0,
        quizDelta: 0,
        quizScoreDelta: 0,
        aiScoreDelta: safeAiScore,
      };
    }

    default:
      return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get("userId")?.trim();

    const challenge = await getOrCreateMonthlyChallenge();

    let participant = null;

    if (userId) {
      const participantResult = await pool.query(
        `SELECT *
         FROM "ChallengeParticipant"
         WHERE "challengeId" = $1
           AND "userId" = $2`,
        [challenge.id, userId],
      );

      participant = participantResult.rows[0] ?? null;
    }

    const leaderboard = await pool.query(
      `SELECT
        cp."userId",
        u.name,
        cp.points,
        cp."lessonsCompleted",
        cp."quizzesPassed",
        cp."quizScore",
        cp."aiScore",
        cp."joinedAt"
       FROM "ChallengeParticipant" cp
       LEFT JOIN "User" u ON u.id = cp."userId"
       WHERE cp."challengeId" = $1
       ORDER BY
         cp.points DESC,
         cp."lessonsCompleted" DESC,
         cp."quizScore" DESC,
         cp."joinedAt" ASC`,
      [challenge.id],
    );

    return NextResponse.json({
      success: true,
      challenge,
      participant,
      joined: Boolean(participant),
      leaderboard: leaderboard.rows.map((row, index) => ({
        rank: index + 1,
        ...row,
      })),
    });
  } catch (error) {
    console.error("Challenge GET error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load challenge.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const userId = String(body?.userId ?? "").trim();
    const action = String(body?.action ?? "join").trim();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: "userId is required.",
        },
        { status: 400 },
      );
    }

    const challenge = await getOrCreateMonthlyChallenge();

    if (action === "join") {
      const id = crypto.randomUUID();

      const result = await pool.query(
        `INSERT INTO "ChallengeParticipant"
          (
            id,
            "challengeId",
            "userId"
          )
         VALUES ($1, $2, $3)
         ON CONFLICT ("challengeId", "userId")
         DO UPDATE SET "updatedAt" = NOW()
         RETURNING *`,
        [id, challenge.id, userId],
      );

      return NextResponse.json({
        success: true,
        joined: true,
        challenge,
        participant: result.rows[0],
      });
    }

    if (action === "activity") {
      const type = String(body?.type ?? "").trim();

      if (!type) {
        return NextResponse.json(
          {
            success: false,
            error: "Activity type is required.",
          },
          { status: 400 },
        );
      }

      const participantResult = await pool.query(
        `SELECT *
         FROM "ChallengeParticipant"
         WHERE "challengeId" = $1
           AND "userId" = $2`,
        [challenge.id, userId],
      );

      if (participantResult.rows.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: "Join the monthly challenge first.",
          },
          { status: 400 },
        );
      }

      const score = Number(body?.score ?? 0);
      const activity = calculateActivity(type, score);

      if (!activity) {
        return NextResponse.json(
          {
            success: false,
            error: "Unsupported challenge activity.",
          },
          { status: 400 },
        );
      }

      /*
       * Prevent duplicate lesson/quiz/AI awards.
       *
       * The metadata should contain a stable activityId.
       * For example:
       *   lesson:<lessonId>
       *   quiz:<quizId>
       *   ai:<evaluationId>
       */
      const metadata = body?.metadata ?? {};
      const activityId = String(metadata?.activityId ?? "").trim();

      if (!activityId) {
        return NextResponse.json(
          {
            success: false,
            error: "metadata.activityId is required.",
          },
          { status: 400 },
        );
      }

      const duplicate = await pool.query(
        `SELECT id
         FROM "ChallengeActivity"
         WHERE "challengeId" = $1
           AND "userId" = $2
           AND metadata::jsonb ->> 'activityId' = $3
         LIMIT 1`,
        [challenge.id, userId, activityId],
      );

      if (duplicate.rows.length > 0) {
        return NextResponse.json({
          success: true,
          duplicate: true,
          message: "Challenge activity already recorded.",
        });
      }

      const participant = participantResult.rows[0];

      const newPoints =
        Number(participant.points) + activity.points;

      const lessonsCompleted =
        Number(participant.lessonsCompleted) +
        activity.lessonDelta;

      const quizzesPassed =
        Number(participant.quizzesPassed) +
        activity.quizDelta;

      const quizScore =
        Number(participant.quizScore) +
        activity.quizScoreDelta;

      const aiScore =
        Number(participant.aiScore) +
        activity.aiScoreDelta;

      await pool.query(
        `UPDATE "ChallengeParticipant"
         SET
           points = $1,
           "lessonsCompleted" = $2,
           "quizzesPassed" = $3,
           "quizScore" = $4,
           "aiScore" = $5,
           "updatedAt" = NOW()
         WHERE "challengeId" = $6
           AND "userId" = $7`,
        [
          newPoints,
          lessonsCompleted,
          quizzesPassed,
          quizScore,
          aiScore,
          challenge.id,
          userId,
        ],
      );

      await pool.query(
        `INSERT INTO "ChallengeActivity"
          (
            id,
            "challengeId",
            "userId",
            type,
            points,
            metadata
          )
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          crypto.randomUUID(),
          challenge.id,
          userId,
          type,
          activity.points,
          JSON.stringify(metadata),
        ],
      );

      return NextResponse.json({
        success: true,
        message: "Challenge activity recorded.",
        pointsAwarded: activity.points,
        participant: {
          points: newPoints,
          lessonsCompleted,
          quizzesPassed,
          quizScore,
          aiScore,
        },
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: "Unknown challenge action.",
      },
      { status: 400 },
    );
  } catch (error) {
    console.error("Challenge POST error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to update challenge.",
      },
      { status: 500 },
    );
  }
}
