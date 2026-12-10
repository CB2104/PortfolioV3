import { hasPortfolioRequestOrigin } from "@/lib/portfolio-request-origin";
import {
  buildInstruction,
  deferredReply,
  OUT_OF_SCOPE,
  readPage,
  replyLinks,
} from "@/features/chatbot/chat-context.server";
import { MAX_CHAT_MESSAGE_LENGTH, type ChatQuestion } from "@/features/chatbot/chat-contract";
import {
  BodyTooLarge,
  generateAnswer,
  getChatConfig,
  isRecord,
  readBoundedJson,
} from "@/features/chatbot/chat-provider.server";

const MAX_REQUEST_BYTES = 4096;
const TIMEOUT_MS = 8000;

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function readQuestion(body: unknown): ChatQuestion | null {
  if (!isRecord(body) || Object.keys(body).length !== 3) return null;
  const { locale, pathname, message } = body;
  if (locale !== "en" && locale !== "es") return null;
  if (
    typeof pathname !== "string" || pathname.length > 256 ||
    !pathname.startsWith("/") || pathname.startsWith("//") || /[\s?#\\]/u.test(pathname)
  ) return null;
  if (typeof message !== "string" || message.length > MAX_CHAT_MESSAGE_LENGTH || !message.trim()) return null;

  return { locale, pathname, message: message.trim() };
}

export async function POST(request: Request) {
  const config = getChatConfig();
  if (!config) return json({ error: "unavailable" }, 404);

  if (!hasPortfolioRequestOrigin(request)) {
    return json({ error: "forbidden" }, 403);
  }
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "invalid" }, 415);
  }

  const deadline = new AbortController();
  const timeout = setTimeout(() => deadline.abort(), TIMEOUT_MS);
  const signal = AbortSignal.any([request.signal, deadline.signal]);

  try {
    let body: unknown;
    try {
      body = await readBoundedJson(request, MAX_REQUEST_BYTES, signal);
    } catch (error) {
      if (deadline.signal.aborted) return json({ error: "timeout" }, 408);
      if (error instanceof BodyTooLarge) return json({ error: "invalid" }, 413);
      return json({ error: "invalid" }, 400);
    }

    const question = readQuestion(body);
    if (!question) return json({ error: "invalid" }, 400);

    const { locale, pathname, message } = question;
    const page = readPage(locale, pathname);
    const answer = await generateAnswer(config, buildInstruction(locale, page), message, signal);
    if (!answer || answer.includes(OUT_OF_SCOPE)) return json(deferredReply(locale));

    return json({ answer, links: replyLinks(locale, page, message) });
  } catch {
    return deadline.signal.aborted
      ? json({ error: "timeout" }, 504)
      : json({ error: "unavailable" }, 502);
  } finally {
    clearTimeout(timeout);
  }
}
