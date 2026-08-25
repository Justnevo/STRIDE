import { NextResponse } from "next/server";
import {
  callOpenRouterJSON,
  OpenRouterRateLimitError,
  OpenRouterTimeoutError,
} from "@/lib/ai";

type EvaluateRequest = {
  question: string;
  answer: string;
  expectedConcept?: string;
  category?: string;
  topic?: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as EvaluateRequest;

    const question = String(body.question ?? "").trim();
    const answer = String(body.answer ?? "").trim();
    const expectedConcept = String(body.expectedConcept ?? "").trim();
    const category = String(body.category ?? "").trim();
    const topic = String(body.topic ?? "").trim();

    if (!question || !answer) {
      return NextResponse.json(
        {
          error: "Question and answer are required.",
        },
        { status: 400 },
      );
    }

    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json(
        {
          error: "OPENROUTER_API_KEY is not configured.",
        },
        { status: 500 },
      );
    }

    const prompt = `
You are Stride's answer evaluator.

Evaluate a learner's written answer fairly.

CATEGORY:
${category}

TOPIC:
${topic}

QUESTION:
${question}

EXPECTED CONCEPT:
${expectedConcept || "Use the question and lesson topic to determine what understanding is required."}

LEARNER ANSWER:
${answer}

Important rules:

- Judge understanding, not exact wording.
- Minor grammar or spelling mistakes should not cause failure.
- Give credit when the learner expresses the correct idea in their own words.
- If the answer is partially correct, identify what is missing.
- If the answer is incorrect, identify the main misconception.
- Be encouraging.
- Do not give full credit simply because the learner repeats a keyword.
- Return ONLY valid JSON.

Return exactly:

{
  "correct": true,
  "score": 0,
  "feedback": "Short helpful feedback.",
  "weakConcept": "The concept that needs reinforcement, or empty string if none.",
  "strength": "The concept the learner demonstrated correctly, or empty string if none."
}

Score meaning:

90-100 = excellent understanding
70-89 = mostly correct
50-69 = partial understanding
1-49 = weak understanding
0 = no meaningful understanding
`;

    let evaluation: any;

    try {
      evaluation = await callOpenRouterJSON({
        system:
          "You are a precise educational evaluator. Return valid JSON only.",
        prompt,
        temperature: 0.2,
        timeoutMs: 25000,
        attemptsPerKey: 2,
      });
    } catch (aiError) {
      console.error("Evaluation error:", aiError);

      if (aiError instanceof OpenRouterRateLimitError) {
        return NextResponse.json({ error: aiError.message }, { status: 429 });
      }

      if (aiError instanceof OpenRouterTimeoutError) {
        return NextResponse.json({ error: aiError.message }, { status: 504 });
      }

      return NextResponse.json(
        {
          error:
            aiError instanceof Error
              ? aiError.message
              : "Failed to evaluate answer.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      evaluation: {
        correct: Boolean(evaluation.correct),
        score: Math.max(
          0,
          Math.min(100, Number(evaluation.score) || 0),
        ),
        feedback: String(evaluation.feedback ?? ""),
        weakConcept: String(evaluation.weakConcept ?? ""),
        strength: String(evaluation.strength ?? ""),
      },
    });
  } catch (error) {
    console.error("Evaluation error:", error);

    return NextResponse.json(
      {
        error: "Failed to evaluate answer.",
      },
      { status: 500 },
    );
  }
}
