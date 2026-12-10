import "server-only";

const API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models";

export function getChatConfig() {
  if (process.env.PORTFOLIO_CHAT_ENABLED !== "1") return null;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim().replace(/^models\//, "");
  if (!apiKey || !model || !/^[a-z0-9][a-z0-9._-]{0,100}$/i.test(model)) return null;

  return { apiKey, model };
}

type ChatConfig = NonNullable<ReturnType<typeof getChatConfig>>;

export class BodyTooLarge extends Error {}

export async function readBoundedJson(
  input: Request | Response,
  maxBytes: number,
  signal: AbortSignal,
): Promise<unknown> {
  if (Number(input.headers.get("Content-Length")) > maxBytes) {
    void input.body?.cancel().catch(() => {});
    throw new BodyTooLarge();
  }
  if (!input.body) throw new SyntaxError("Missing input body");

  const reader = input.body.getReader();
  const cancel = () => { void reader.cancel().catch(() => {}); };
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let result = "";

  signal.addEventListener("abort", cancel, { once: true });
  try {
    while (true) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw new BodyTooLarge();
      result += decoder.decode(value, { stream: true });
    }
    return JSON.parse(result + decoder.decode());
  } catch (error) {
    cancel();
    throw error;
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractText(payload: unknown): string | null {
  if (!isRecord(payload)) throw new Error("Invalid provider response");
  if (isRecord(payload.promptFeedback) && payload.promptFeedback.blockReason) return null;
  if (!Array.isArray(payload.candidates)) throw new Error("Missing provider candidates");

  const candidate: unknown = payload.candidates[0];
  if (!isRecord(candidate) || candidate.finishReason !== "STOP") return null;
  if (!isRecord(candidate.content) || !Array.isArray(candidate.content.parts)) return null;

  const parts: unknown[] = candidate.content.parts;
  const answer = parts
    .filter((part): part is { text: string } =>
      isRecord(part) && part.thought !== true && typeof part.text === "string",
    )
    .map((part) => part.text)
    .join("")
    .trim();

  // The browser displays plain text and renders links from the portfolio allowlist.
  const linkLike = /\b(?:(?:https?|ftp|mailto|javascript|data):\S|www\.)|\]\s*[([]|<\/?[a-z]|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b[\w.-]+\.(?:com|org|net|io|dev|app|edu|gov|co)\b/iu;
  return answer && answer.length <= 1200 && !linkLike.test(answer) ? answer : null;
}

export async function generateAnswer(
  config: ChatConfig,
  instruction: string,
  message: string,
  signal: AbortSignal,
) {
  const response = await fetch(`${API_ROOT}/${config.model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": config.apiKey },
    cache: "no-store",
    redirect: "error",
    signal,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instruction }] },
      contents: [{ role: "user", parts: [{ text: message }] }],
      generationConfig: { maxOutputTokens: 450, temperature: 0.2 },
    }),
  });

  if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    throw new Error("Provider unavailable");
  }
  return extractText(await readBoundedJson(response, 16_384, signal));
}
