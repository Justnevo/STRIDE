import { NextResponse } from "next/server";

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
You are AdaptLearn's answer evaluator.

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
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content:
                "You are a precise educational evaluator. Return valid JSON only.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
        }),
      },
    );

    const responseText = await response.text();

    if (!response.ok) {
      console.error(
        "OpenRouter evaluation error:",
        response.status,
        responseText,
      );

      return NextResponse.json(
        {
          error: "AI evaluation service returned an error.",
        },
        { status: 502 },
      );
    }

    let data: any;

    try {
      data = JSON.parse(responseText);
    } catch {
      console.error("Invalid AI response:", responseText);

      return NextResponse.json(
        {
          error: "Invalid response from AI service.",
        },
        { status: 502 },
      );
    }

    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json(
        {
          error: "AI did not return an evaluation.",
        },
        { status: 502 },
      );
    }

    const cleaned = content
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1) {
      console.error("AI evaluation was not JSON:", content);

      return NextResponse.json(
        {
          error: "AI returned an invalid evaluation.",
        },
        { status: 502 },
      );
    }

    const evaluation = JSON.parse(
      cleaned.slice(start, end + 1),
    );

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
