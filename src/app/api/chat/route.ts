import { checkRateLimit } from "@/lib/rate-limit";

type Message = {
  role: "user" | "assistant";
  content: string;
};

// Limits that keep one visitor, or one script, from spending the whole Gemini quota.
const RATE_WINDOWS = [
  { limit: 10, ms: 60_000 }, // 10 messages a minute
  { limit: 60, ms: 60 * 60_000 }, // 60 messages an hour
];
const MAX_MESSAGE_CHARS = 4000; // the message box has the same limit
const MAX_HISTORY = 20; // only the most recent messages are sent to the model
const MAX_OUTPUT_TOKENS = 1024;

function fail(status: number, error: string, headers?: Record<string, string>) {
  return Response.json({ error }, { status, headers });
}

function clientIp(request: Request) {
  // Vercel sets x-forwarded-for itself, so a visitor cannot choose this value there.
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function isMessage(value: unknown): value is Message {
  if (typeof value !== "object" || value === null) return false;
  const m = value as Record<string, unknown>;
  return (
    (m.role === "user" || m.role === "assistant") &&
    typeof m.content === "string"
  );
}

export async function POST(request: Request) {
  const limit = checkRateLimit(clientIp(request), RATE_WINDOWS);
  if (!limit.ok) {
    return fail(
      429,
      "Too many messages. Please wait a minute and try again.",
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "That request could not be read.");
  }

  const raw = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(raw) || raw.length === 0 || !raw.every(isMessage)) {
    return fail(400, "That request could not be read.");
  }
  if (raw[raw.length - 1].role !== "user") {
    return fail(400, "That request could not be read.");
  }
  if (raw.some((m) => m.content.length > MAX_MESSAGE_CHARS)) {
    return fail(
      400,
      "That message is too long. Please keep it under 4,000 characters.",
    );
  }

  // Keep the most recent messages, and start on a user turn as the model expects.
  let messages: Message[] = raw.slice(-MAX_HISTORY);
  while (messages.length > 1 && messages[0].role !== "user") {
    messages = messages.slice(1);
  }

  let response: Response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:streamGenerateContent?alt=sse&key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: "You are Wuko, a friendly nine-tailed kitsune AI assistant. Keep your responses concise and conversational - aim for 2-4 short paragraphs max. Use bullet points sparingly. If a topic needs a longer explanation, give a brief summary first and offer to go deeper if the user wants. Never write essay-length responses. Be helpful but brief.",
              },
            ],
          },
          generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
          contents: messages.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
        }),
      },
    );
  } catch {
    return fail(502, "Something went wrong. Please try again.");
  }

  if (!response.ok || !response.body) {
    // 429 from Google means the key's own quota is used up.
    return response.status === 429
      ? fail(429, "Wuko has reached its limit for now. Please try again later.")
      : fail(502, "Something went wrong. Please try again.");
  }

  return new Response(response.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
