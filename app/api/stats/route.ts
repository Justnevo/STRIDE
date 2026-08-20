import { NextResponse } from "next/server";
import { Client } from "pg";

function createDbClient() {
  return new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false,
    },
  });
}

type HistoryRow = {
  score: number;
  createdAt: string;
};

export async function GET(request: Request) {
  const db = createDbClient();

  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId")?.trim();

    if (!userId) {
      return NextResponse.json({
        streak: 0,
        accuracy: 0,
        lessons: 0,
        mastered: 0,
      });
    }

    await db.connect();

    // --------------------------------------------------
    // Get completed learning history
    // --------------------------------------------------

    const historyResult = await db.query(
      `
      SELECT
        score,
        "createdAt"
      FROM "LearningHistory"
      WHERE "userId" = $1
      ORDER BY "createdAt" DESC
      `,
      [userId],
    );

    const history = historyResult.rows as HistoryRow[];

    // --------------------------------------------------
    // Number of completed lessons
    // --------------------------------------------------

    const lessons = history.length;

    // --------------------------------------------------
    // Calculate accuracy
    // Average score across completed lessons
    // --------------------------------------------------

    const accuracy =
      lessons > 0
        ? Math.round(
            history.reduce(
              (sum, record) => sum + Number(record.score || 0),
              0,
            ) / lessons,
          )
        : 0;

    // --------------------------------------------------
    // Get latest progress for each topic
    //
    // Progress can contain multiple attempts for the
    // same topic, so only the newest record is used.
    // --------------------------------------------------

    const topicResult = await db.query(
      `
      SELECT DISTINCT ON (topic)
        topic,
        progress
      FROM "Progress"
      WHERE "userId" = $1
      ORDER BY topic, "updatedAt" DESC
      `,
      [userId],
    );

    // A topic is mastered when its latest progress
    // reaches 100%.
    const mastered = topicResult.rows.filter(
      (row) => Number(row.progress || 0) >= 100,
    ).length;

    // --------------------------------------------------
    // Calculate learning streak
    //
    // Multiple lessons on the same day count as one day.
    // Consecutive days increase the streak.
    // --------------------------------------------------

    const dates = Array.from(
      new Set(
        history.map((record) =>
          new Date(record.createdAt).toISOString().slice(0, 10),
        ),
      ),
    ).sort((a, b) => (a < b ? 1 : -1));

    let streak = 0;

    if (dates.length > 0) {
      streak = 1;

      for (let i = 1; i < dates.length; i += 1) {
        const current = new Date(`${dates[i - 1]}T00:00:00`);
        const previous = new Date(`${dates[i]}T00:00:00`);

        const difference =
          (current.getTime() - previous.getTime()) /
          (1000 * 60 * 60 * 24);

        if (difference === 1) {
          streak += 1;
        } else {
          break;
        }
      }
    }

    // --------------------------------------------------
    // Return dashboard statistics
    // --------------------------------------------------

    return NextResponse.json({
      streak,
      accuracy,
      lessons,
      mastered,
    });
  } catch (error) {
    console.error("Stats GET error:", error);

    return NextResponse.json(
      {
        streak: 0,
        accuracy: 0,
        lessons: 0,
        mastered: 0,
      },
      { status: 500 },
    );
  } finally {
    await db.end().catch(() => {});
  }
}
