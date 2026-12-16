import { hasPortfolioRequestOrigin } from "@/lib/portfolio-request-origin";
import {
  buildInstruction,
  deferredReply,
  OUT_OF_SCOPE,
  readPage,
  replyLinks,
} from "@/features/chatbot/chat-context.server";
import {
  MAX_CHAT_MESSAGE_LENGTH,
  type ChatHistoryItem,
  type ChatQuestion,
} from "@/features/chatbot/chat-contract";
import {
  BodyTooLarge,
  generateAnswer,
  getChatConfig,
  isRecord,
  readBoundedJson,
} from "@/features/chatbot/chat-provider.server";

const MAX_REQUEST_BYTES = 4096;
const TIMEOUT_MS = 8000;
const ALLOWED_KEYS = new Set(["locale", "pathname", "message", "history"]);

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function parseHistory(raw: unknown): ChatHistoryItem[] | null {
  if (!Array.isArray(raw)) return null;
  const items: ChatHistoryItem[] = [];

  for (const entry of raw.slice(-8)) {
    if (!isRecord(entry)) return null;
    const entryKeys = Object.keys(entry);
    if (entryKeys.length !== 2 || !("role" in entry) || !("content" in entry)) {
      return null;
    }
    const { role, content } = entry;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;

    const trimmed = content.trim().slice(0, MAX_CHAT_MESSAGE_LENGTH);
    if (trimmed) items.push({ role, content: trimmed });
  }

  return items;
}

function readQuestion(body: unknown): ChatQuestion | null {
  if (!isRecord(body)) return null;
  const keys = Object.keys(body);
  if (keys.length < 3 || keys.length > 4) return null;
  if (keys.some((k) => !ALLOWED_KEYS.has(k))) return null;

  const { locale, pathname, message, history } = body;
  if (locale !== "en" && locale !== "es") return null;
  if (
    typeof pathname !== "string" ||
    pathname.length > 256 ||
    !pathname.startsWith("/") ||
    pathname.startsWith("//") ||
    /[\s?#\\]/u.test(pathname)
  ) {
    return null;
  }
  if (
    typeof message !== "string" ||
    message.length > MAX_CHAT_MESSAGE_LENGTH ||
    !message.trim()
  ) {
    return null;
  }

  let parsedHistory: ChatHistoryItem[] | undefined;
  if (history !== undefined) {
    const validHistory = parseHistory(history);
    if (!validHistory) return null;
    if (validHistory.length > 0) parsedHistory = validHistory;
  }

  return {
    locale,
    pathname,
    message: message.trim(),
    ...(parsedHistory ? { history: parsedHistory } : {}),
  };
}

export async function POST(request: Request) {
  const config = getChatConfig();
  if (!config) return json({ error: "unavailable" }, 404);

  if (!hasPortfolioRequestOrigin(request)) {
    return json({ error: "forbidden" }, 403);
  }
  if (
    request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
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

    const { locale, pathname, message, history } = question;
    const page = readPage(locale, pathname);
    const baseInstruction = buildInstruction(locale, page);
    const historyContext =
      history && history.length > 0
        ? `\n\nConversation context:\n${history
            .map(
              (turn) =>
                `${turn.role === "assistant" ? "Assistant" : "Visitor"}: ${turn.content}`,
            )
            .join("\n")}`
        : "";

    const answer = await generateAnswer(
      config,
      `${baseInstruction}${historyContext}`,
      message,
      signal,
    );

    if (!answer || answer.includes(OUT_OF_SCOPE)) {
      return json(deferredReply(locale));
    }

    return json({ answer, links: replyLinks(locale, page, message) });
  } catch {
    return deadline.signal.aborted
      ? json({ error: "timeout" }, 504)
      : json({ error: "unavailable" }, 502);
  } finally {
    clearTimeout(timeout);
  }
}
