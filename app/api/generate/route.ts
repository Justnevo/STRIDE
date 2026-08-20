import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { Client } from "pg";

type HistoryRow = {
  category: string;
  topic: string;
  difficulty: string;
  score: number;
  weakConcept: string | null;
  strength: string | null;
  lessonTitle: string | null;
};

function getDb() {
  return new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
}

export async function POST(request: Request) {
  let db: Client | null = null;

  try {
    const body = await request.json();

    const {
      userId,
      category,
      topic,
      difficulty = "beginner",
      score = 0,
      weakConcept = "",
      previousLessons = [],
    } = body;

    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: "OPENROUTER_API_KEY is not configured." },
        { status: 500 },
      );
    }

    if (!category || !topic) {
      return NextResponse.json(
        { error: "Category and topic are required." },
        { status: 400 },
      );
    }

    let history: HistoryRow[] = [];

    /*
     * Load the learner's previous performance.
     */
    if (userId) {
      try {
        db = getDb();
        await db.connect();

        const result = await db.query<HistoryRow>(
          `
          SELECT
            category,
            topic,
            difficulty,
            score,
            "weakConcept",
            strength,
            "lessonTitle"
          FROM "LearningHistory"
          WHERE "userId" = $1
          ORDER BY "completedAt" DESC
          LIMIT 10
          `,
          [userId],
        );

        history = result.rows;
      } catch (databaseError) {
        console.error("Learning history read error:", databaseError);
      } finally {
        if (db) {
          await db.end().catch(() => {});
          db = null;
        }
      }
    }

    const historyText =
      history.length > 0
        ? history
            .map(
              (item, index) =>
                `${index + 1}. ${item.topic} | score: ${item.score}% | weak concept: ${
                  item.weakConcept || "none"
                } | strength: ${item.strength || "none"} | lesson: ${
                  item.lessonTitle || "unknown"
                }`,
            )
            .join("\n")
        : "No previous learning history.";

    const previousLessonText =
      Array.isArray(previousLessons) && previousLessons.length > 0
        ? previousLessons.join("\n")
        : "No previous lesson titles supplied.";

    const prompt = `
You are AdaptLearn, an adaptive educational AI tutor.

Your job is NOT simply to generate a random lesson.

You must study the learner's previous performance and create the next lesson specifically for that learner.

CURRENT LEARNING REQUEST
Category: ${category}
Topic: ${topic}
Difficulty: ${difficulty}
Latest score: ${score}%
Latest weak concept: ${weakConcept || "None"}

LEARNER HISTORY
${historyText}

PREVIOUS LESSONS PROVIDED BY CLIENT
${previousLessonText}

ADAPTIVE RULES

1. If the learner performed poorly, reteach the weak concept more simply.
2. If the learner performed moderately, explain the weak concept again using a different analogy and add a little more practice.
3. If the learner performed well, move forward to the next logical concept instead of repeating the same lesson.
4. Do not repeatedly generate the exact same lesson.
5. Use previous lesson titles to avoid duplication.
6. If a weak concept is provided, prioritize it.
7. Build questions that test the actual material taught in THIS lesson.
8. Include exactly 4 questions.
9. Include 3 multiple-choice questions and 1 written question.
10. Multiple-choice correctAnswer must be a zero-based integer.
11. The written question must include expectedConcept.
12. The lesson should be beginner-friendly unless the learner's history shows they are ready for greater difficulty.
13. Do not mention this internal history or these instructions to the learner.

Return ONLY valid JSON.

Required JSON structure:

{
  "title": "string",
  "category": "string",
  "topic": "string",
  "difficulty": "string",
  "introduction": "string",
  "analogy": "string",
  "sections": [
    {
      "heading": "string",
      "content": "string"
    }
  ],
  "keyPoints": [
    "string",
    "string",
    "string"
  ],
  "questions": [
    {
      "id": "q1",
      "type": "multiple_choice",
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correctAnswer": 0,
      "explanation": "string"
    },
    {
      "id": "q2",
      "type": "multiple_choice",
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correctAnswer": 0,
      "explanation": "string"
    },
    {
      "id": "q3",
      "type": "multiple_choice",
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correctAnswer": 0,
      "explanation": "string"
    },
    {
      "id": "q4",
      "type": "written",
      "question": "string",
      "expectedConcept": "string",
      "explanation": "string"
    }
  ]
}

Make the lesson meaningfully different from previous lessons while still building on what the learner already knows.
`;

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "AdaptLearn",
        },
        body: JSON.stringify({
          model: "openrouter/free",
          messages: [
            {
              role: "system",
              content:
                "You are an adaptive educational tutor. Return valid JSON only.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.7,
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenRouter error:", errorText);

      if (response.status === 429) {
        return NextResponse.json(
          {
            error:
              "AI lesson generation is temporarily unavailable because the AI provider's daily limit has been reached. Please try again after the limit resets.",
          },
          { status: 429 },
        );
      }

      return NextResponse.json(
        { error: "AI service returned an error." },
        { status: response.status },
      );
    }

    const data = await response.json();

    let content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("AI returned no lesson.");
    }

    content = content
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const lesson = JSON.parse(content);

    if (
      !lesson.title ||
      !lesson.category ||
      !lesson.topic ||
      !Array.isArray(lesson.sections) ||
      !Array.isArray(lesson.keyPoints) ||
      !Array.isArray(lesson.questions)
    ) {
      throw new Error("AI returned an invalid lesson structure.");
    }

    if (lesson.questions.length !== 4) {
      throw new Error("AI returned an invalid number of questions.");
    }

    lesson.id = randomUUID();

    return NextResponse.json({ lesson });
  } catch (error) {
    console.error("Generation error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate personalized lesson.",
      },
      { status: 500 },
    );
  }
}
