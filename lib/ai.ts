/**
 * Shared helper for calling OpenRouter and getting back parsed JSON.
 *
 * This exists because the raw fetch-and-JSON.parse pattern that was
 * duplicated across /api/generate and /api/evaluate had three problems
 * that showed up as "the app looks frozen / unresponsive":
 *
 * 1. No timeout — a slow free-tier model could hang the request
 *    indefinitely with no feedback to the user.
 * 2. No retry — a single malformed JSON response (common on free models)
 *    failed the whole request instead of trying again.
 * 3. Duplicated, inconsistent JSON-extraction logic between routes.
 */

export class OpenRouterRateLimitError extends Error {
  status = 429 as const;
}

export class OpenRouterTimeoutError extends Error {
  status = 504 as const;
}

export class OpenRouterResponseError extends Error {
  status = 502 as const;
}

function extractJson(raw: string): string {
  const content = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start === -1 || end === -1 || end < start) {
    throw new OpenRouterResponseError(
      "The AI response did not contain valid JSON.",
    );
  }

  return content.slice(start, end + 1);
}

type CallOptions = {
  system: string;
  prompt: string;
  temperature?: number;
  timeoutMs?: number;
  maxAttempts?: number;
};

export async function callOpenRouterJSON<T = unknown>({
  system,
  prompt,
  temperature = 0.6,
  timeoutMs = 35000,
  maxAttempts = 2,
}: CallOptions): Promise<T> {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "Stride",
          },
          body: JSON.stringify({
            model: "openrouter/free",
            // Tighten temperature on the retry attempt to push the model
            // toward stricter, more parseable formatting.
            temperature: attempt === 1 ? temperature : Math.min(temperature, 0.2),
            messages: [
              { role: "system", content: system },
              { role: "user", content: prompt },
            ],
          }),
          signal: AbortSignal.timeout(timeoutMs),
        },
      );

      if (response.status === 429) {
        throw new OpenRouterRateLimitError(
          "AI generation is temporarily unavailable because the AI provider's rate limit was reached. Please wait a moment and try again.",
        );
      }

      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        throw new OpenRouterResponseError(
          `AI service returned an error (${response.status}). ${errorText.slice(0, 200)}`,
        );
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;

      if (!content) {
        throw new OpenRouterResponseError("AI returned an empty response.");
      }

      const jsonText = extractJson(content);
      return JSON.parse(jsonText) as T;
    } catch (error) {
      lastError = error;

      // Rate limits won't be fixed by retrying immediately — surface it now.
      if (error instanceof OpenRouterRateLimitError) {
        throw error;
      }

      const isAbort =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");

      if (isAbort) {
        lastError = new OpenRouterTimeoutError(
          "The AI service took too long to respond. Please try again.",
        );
      }

      if (attempt < maxAttempts) {
        continue;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("AI request failed.");
}
