import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

vi.mock("server-only", () => ({}));

const origin = "https://portfolio.example";
const endpoint = new URL("/api/contact", origin);

const message = {
  locale: "es",
  intent: "project",
  name: "  Ana Pérez  ",
  email: "ana@example.net",
  message: "  Me gustaría conversar sobre un proyecto.  ",
};

function contactRequest(body: BodyInit = JSON.stringify(message), headers: Record<string, string> = {}) {
  return new Request(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin, ...headers },
    body,
    ...(body instanceof ReadableStream ? { duplex: "half" } : {}),
  });
}

describe("POST /api/contact", () => {
  const provider = vi.fn<typeof fetch>();

  beforeEach(() => {
    provider.mockReset();
    vi.stubGlobal("fetch", provider);
    vi.stubEnv("EMAILJS_SERVICE_ID", "service-test");
    vi.stubEnv("EMAILJS_TEMPLATE_ID", "template-test");
    vi.stubEnv("EMAILJS_PUBLIC_KEY", "public-test");
    vi.stubEnv("EMAILJS_PRIVATE_KEY", "private-test");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each([
    ["es", true, "Recibí tu mensaje"],
    ["en", false, "I received your message"],
  ])("sends only the fixed template parameters for %s and acknowledges EmailJS acceptance", async (locale, isSpanish, confirmationSubject) => {
    provider.mockResolvedValueOnce(new Response("OK", { status: 200 }));
    const body = JSON.stringify({
      ...message,
      locale,
      to_email: "another@example.net",
      is_spanish: !isSpanish,
      confirmation_subject: "Unexpected subject",
    });
    const response = await POST(contactRequest(body));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(provider).toHaveBeenCalledExactlyOnceWith(
      "https://api.emailjs.com/api/v1.0/email/send",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        redirect: "error",
        signal: expect.any(AbortSignal),
      }),
    );
    expect(JSON.parse(provider.mock.calls[0][1]?.body as string)).toEqual({
      service_id: "service-test",
      template_id: "template-test",
      user_id: "public-test",
      accessToken: "private-test",
      template_params: {
        from_name: "Ana Pérez",
        reply_to: "ana@example.net",
        intent: "project",
        message: "Me gustaría conversar sobre un proyecto.",
        is_spanish: isSpanish,
        confirmation_subject: confirmationSubject,
      },
    });
  });

  it.each([
    "{",
    JSON.stringify(null),
    JSON.stringify({ ...message, locale: "fr" }),
    JSON.stringify({ ...message, intent: "newsletter" }),
    JSON.stringify({ ...message, name: " " }),
    JSON.stringify({ ...message, name: "Ana\r\nBcc: other@example.net" }),
    JSON.stringify({ ...message, email: "ana@example.net,other@example.net" }),
    JSON.stringify({ ...message, message: "m".repeat(3001) }),
    JSON.stringify({ ...message, message: " " }),
  ])("rejects malformed or unsupported input before calling EmailJS", async (body) => {
    const response = await POST(contactRequest(body));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, code: "invalid_request" });
    expect(provider).not.toHaveBeenCalled();
  });

  it("requires JSON and rejects excessively large bodies, even when a stream understates its size", async () => {
    const encoded = new TextEncoder().encode(JSON.stringify({
      ...message,
      extra: "á".repeat(24_000),
    }));
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoded.subarray(0, 10_000));
        controller.enqueue(encoded.subarray(10_000));
        controller.close();
      },
    });

    const requests = [
      contactRequest(JSON.stringify(message), { "Content-Type": "text/plain" }),
      contactRequest(JSON.stringify(message), { "Content-Length": "25000" }),
      contactRequest(body, { "Content-Length": "20" }),
    ];
    for (const request of requests) {
      expect((await POST(request)).status).toBe(400);
    }
    expect(provider).not.toHaveBeenCalled();
  });

  it.each(["", "null", "http://portfolio.example", "https://another.example"])(
    "rejects a missing, opaque or different origin",
    async (requestOrigin) => {
      const response = await POST(contactRequest(undefined, { Origin: requestOrigin }));

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ ok: false, code: "forbidden" });
      expect(provider).not.toHaveBeenCalled();
    },
  );

  it("rejects a filled honeypot without reporting delivery", async () => {
    const body = JSON.stringify({ ...message, companyWebsite: "https://example.net" });
    const response = await POST(contactRequest(body));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, code: "invalid_request" });
    expect(provider).not.toHaveBeenCalled();
  });

  it("rejects cross-site browser fetch metadata", async () => {
    const response = await POST(contactRequest(undefined, { "Sec-Fetch-Site": "same-site" }));

    expect(response.status).toBe(403);
    expect(provider).not.toHaveBeenCalled();
  });


  it("ignores forwarded host and protocol when checking origin", async () => {
    const response = await POST(contactRequest(undefined, {
      Origin: "http://another.example",
      "X-Forwarded-Host": "another.example",
      "X-Forwarded-Proto": "http",
    }));

    expect(response.status).toBe(403);
    expect(provider).not.toHaveBeenCalled();
  });

  it("returns unavailable when any required credential is blank", async () => {
    vi.stubEnv("EMAILJS_PRIVATE_KEY", "  ");
    const response = await POST(contactRequest());

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, code: "unavailable" });
    expect(provider).not.toHaveBeenCalled();
  });

  it.each([
    [429, 429, "rate_limited"],
    [422, 502, "delivery_failed"],
    [202, 502, "delivery_failed"],
    [503, 502, "delivery_failed"],
  ])("maps EmailJS %i to a safe %i response", async (providerStatus, status, code) => {
    provider.mockResolvedValueOnce(new Response("provider-private error", { status: providerStatus }));

    const response = await POST(contactRequest());

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ ok: false, code });
  });

  it("reports the recognized EmailJS failure in development without forwarding provider details", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    provider.mockResolvedValueOnce(new Response("No records found. Details: private-provider-data", { status: 404 }));

    const response = await POST(contactRequest());

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ ok: false, code: "delivery_failed" });
    expect(warn).toHaveBeenCalledExactlyOnceWith("[contact] EmailJS HTTP 404", "Check the Public Key, Service ID and Template ID.");
  });

  it("returns a generic error when the provider request times out", async () => {
    const abort = new AbortController();
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(abort.signal);
    provider.mockImplementationOnce((_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
      abort.abort(new DOMException("provider-private timeout detail", "TimeoutError"));
    }));

    const response = await POST(contactRequest());

    expect(timeout).toHaveBeenCalledWith(8_000);
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ ok: false, code: "delivery_failed" });
  });
});
