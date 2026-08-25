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
 *
 * It also supports an optional second API key (OPENROUTER_API_KEY_2).
 * If the primary key fails for any reason — rate limit, auth error,
 * timeout, bad response — it automatically falls back to the second key
 * before giving up. Both keys are read from environment variables only;
 * never hardcode a key here.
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

function getApiKeys(): string[] {
  return [process.env.OPENROUTER_API_KEY, process.env.OPENROUTER_API_KEY_2]
    .map((key) => key?.trim())
    .filter((key): key is string => Boolean(key));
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
  // Retries attempted per key (e.g. for a malformed-JSON response) before
  // moving on to the next available key.
  attemptsPerKey?: number;
};

async function callWithKey<T>(
  apiKey: string,
  {
    system,
    prompt,
    temperature = 0.6,
    timeoutMs = 35000,
    attemptsPerKey = 2,
  }: Required<Omit<CallOptions, "temperature">> & { temperature?: number },
): Promise<T> {
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= attemptsPerKey; attempt++) {
    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "Stride",
          },
          body: JSON.stringify({
            model: "openrouter/free",
            // Tighten temperature on the retry attempt to push the model
            // toward stricter, more parseable formatting.
            temperature:
              attempt === 1 ? temperature : Math.min(temperature ?? 0.6, 0.2),
            messages: [
              { role: "system", content: system },
              { role: "user", content: prompt },
            ],
          }),
          signal: AbortSignal.timeout(timeoutMs),
        },
      );

      if (response.status === 429 || response.status === 401 || response.status === 403) {
        // Rate limit or auth failure — this key is done for now, don't
        // waste remaining per-key retries, let the caller fall back.
        throw response.status === 429
          ? new OpenRouterRateLimitError(
              "This AI key hit its rate limit.",
            )
          : new OpenRouterResponseError(
              `AI key was rejected (${response.status}).`,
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

      // Rate limit / auth errors won't be fixed by retrying the same key.
      if (
        error instanceof OpenRouterRateLimitError ||
        (error instanceof OpenRouterResponseError &&
          /rejected \(40[13]\)/.test(error.message))
      ) {
        throw error;
      }

      const isAbort =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");

      if (isAbort) {
        lastError = new OpenRouterTimeoutError(
          "The AI service took too long to respond.",
        );
        // A timeout is also not worth retrying on the same key — move on.
        throw lastError;
      }

      if (attempt < attemptsPerKey) {
        continue;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("AI request failed.");
}

export async function callOpenRouterJSON<T = unknown>(
  options: CallOptions,
): Promise<T> {
  const keys = getApiKeys();

  if (keys.length === 0) {
    throw new Error(
      "No OpenRouter API key is configured. Set OPENROUTER_API_KEY (and optionally OPENROUTER_API_KEY_2) as environment variables.",
    );
  }

  let lastError: unknown = null;

  for (let i = 0; i < keys.length; i++) {
    try {
      return await callWithKey<T>(keys[i], {
        system: options.system,
        prompt: options.prompt,
        temperature: options.temperature,
        timeoutMs: options.timeoutMs ?? 35000,
        attemptsPerKey: options.attemptsPerKey ?? 2,
      });
    } catch (error) {
      lastError = error;

      const isLastKey = i === keys.length - 1;

      if (isLastKey) {
        throw lastError;
      }

      // Otherwise, fall through and try the next key.
      console.warn(
        `OpenRouter key ${i + 1} failed, falling back to key ${i + 2}:`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  throw lastError instanceof Error ? lastError : new Error("AI request failed.");
}
