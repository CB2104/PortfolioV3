import { hasPortfolioRequestOrigin } from "@/lib/portfolio-request-origin";
import { getContactEmailConfig } from "@/features/home/contact-email-config.server";
import { contactFieldLimits, contactIntents } from "@/features/home/contact-fields";
import { locales } from "@/i18n/locales";

const emailJsEndpoint = "https://api.emailjs.com/api/v1.0/email/send";
const maxBodyBytes = 24 * 1024;
const providerTimeoutMs = 8_000;
const emailAddress = /^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const emailJsRejectionHints: [RegExp, string][] = [
  [/no records found|(?:service|template) id.*not found/i, "Check the Public Key, Service ID and Template ID."],
  [/insufficient authentication scopes|invalid.grant|reconnect/i, "Check the connected email account and its sending permission."],
  [/recaptcha/i, "Check the template's reCAPTCHA settings."],
  [/recipient|address|reply.to/i, "Check the recipient and Reply-To fields in the templates."],
  [/api access|non.browser|server.side|access.?token|private key|forbidden/i, "Check API Settings and the Private Key."],
  [/quota|limit/i, "Check the EmailJS quota and rate limit."],
];

const errorCodes = {
  400: "invalid_request",
  403: "forbidden",
  429: "rate_limited",
  502: "delivery_failed",
  503: "unavailable",
} as const;

function errorResponse(status: keyof typeof errorCodes) {
  return Response.json({ ok: false, code: errorCodes[status] }, { status });
}

async function logEmailJsRejection(response: Response) {
  const detail = await response.text().catch(() => "");
  const hint = emailJsRejectionHints.find(([pattern]) => pattern.test(detail))?.[1];
  console.warn(`[contact] EmailJS HTTP ${response.status}`, hint ?? "Unrecognized provider rejection.");
}

async function readJson(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  const length = request.headers.get("content-length");

  if (contentType !== "application/json" || !request.body) return null;
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxBodyBytes)) return null;

  const reader = request.body.getReader();
  const buffer = new Uint8Array(maxBodyBytes);
  let size = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        return null;
      }

      buffer.set(value, size);
      size += value.byteLength;
    }

    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, size)));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function getText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length > 0 && text.length <= maxLength ? text : null;
}

function getContactMessage(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const input = value as Record<string, unknown>;
  if (!locales.some((locale) => locale === input.locale)) return null;
  if (input.companyWebsite !== undefined && input.companyWebsite !== "") return null;

  const intent = contactIntents.find((option) => option === input.intent);
  const name = getText(input.name, contactFieldLimits.name);
  const email = getText(input.email, contactFieldLimits.email);
  const message = getText(input.message, contactFieldLimits.message);

  if (!intent || !name || !email || !message) return null;
  if (/[\r\n]/.test(name) || name.includes("\0") || message.includes("\0") || !emailAddress.test(email)) return null;

  const isSpanish = input.locale === "es";
  return {
    from_name: name,
    reply_to: email,
    intent,
    message,
    is_spanish: isSpanish,
    confirmation_subject: isSpanish ? "Recibí tu mensaje" : "I received your message",
  };
}

export async function POST(request: Request) {
  if (!hasPortfolioRequestOrigin(request)) return errorResponse(403);

  const config = getContactEmailConfig();
  if (!config) return errorResponse(503);

  const message = getContactMessage(await readJson(request));
  if (!message) return errorResponse(400);

  try {
    const response = await fetch(emailJsEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: config.serviceId,
        template_id: config.templateId,
        user_id: config.publicKey,
        accessToken: config.privateKey,
        template_params: message,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(providerTimeoutMs),
    });

    if (response.status !== 200 && process.env.NODE_ENV === "development") {
      await logEmailJsRejection(response);
    } else {
      void response.body?.cancel().catch(() => {});
    }
    // EmailJS documents HTTP 200 as acceptance.
    if (response.status === 200) return Response.json({ ok: true });
    if (response.status === 429) return errorResponse(429);
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      console.warn("[contact] EmailJS connection failed.", timedOut ? "Request timed out." : "Connection error.");
    }
    return errorResponse(502);
  }

  return errorResponse(502);
}
