import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/chat/route";

vi.mock("server-only", () => ({}));

const origin = "https://portfolio.example";
const sample = { locale: "en", pathname: "/projects/soky", message: "How does this prototype work?" };
const upstream = vi.fn<typeof fetch>();

function ask(body: unknown = sample, requestOrigin: string | null = origin) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (requestOrigin) headers.set("Origin", requestOrigin);
  return POST(new Request(`${origin}/api/chat`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  }));
}

function gemini(answer: string) {
  return Response.json({
    candidates: [
      {
        finishReason: "STOP",
        content: { parts: [{ text: "Internal reasoning", thought: true }, { text: answer }] },
      },
    ],
  });
}

describe("portfolio chatbot", () => {
  beforeEach(() => {
    upstream.mockReset();
    vi.stubGlobal("fetch", upstream);
    vi.stubEnv("PORTFOLIO_CHAT_ENABLED", "1");
    vi.stubEnv("GEMINI_API_KEY", "test-only-key");
    vi.stubEnv("GEMINI_MODEL", "models/gemini-test");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it.each(["PORTFOLIO_CHAT_ENABLED", "GEMINI_API_KEY", "GEMINI_MODEL"])(
    "closes access when %s is missing",
    async (name) => {
      vi.stubEnv(name, "");
      expect((await ask()).status).toBe(404);
      expect(upstream).not.toHaveBeenCalled();
    },
  );

  it.each([null, "https://other.test"])("rejects the request origin %s", async (requestOrigin) => {
    expect((await ask(sample, requestOrigin)).status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("supports the configured public origin when Next assigns an internal URL", async () => {
    vi.stubEnv("PORTFOLIO_SITE_URL", origin);
    upstream.mockResolvedValueOnce(gemini("SOKY is an ordering prototype."));
    const response = await POST(new Request("http://n/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: origin,
        Host: "portfolio.example",
        "X-Forwarded-Proto": "https",
        "Sec-Fetch-Site": "same-origin",
      },
      body: JSON.stringify(sample),
    }));
    expect(response.status).toBe(200);
  });

  it("rejects explicitly cross-site browser requests", async () => {
    const response = await POST(new Request(`${origin}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: origin,
        "Sec-Fetch-Site": "cross-site",
      },
      body: JSON.stringify(sample),
    }));
    expect(response.status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });

  it.each([
    { ...sample, locale: "fr" },
    { ...sample, pathname: "https://other.test/projects/soky" },
    { ...sample, message: " " },
    { ...sample, message: "x".repeat(701) },
    { ...sample, previousMessages: ["another visitor's question"] },
  ])("rejects invalid or extra input", async (body) => {
    expect((await ask(body)).status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("rejects oversized bodies even without Content-Length", async () => {
    const res = await POST(new Request(`${origin}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify(sample).padEnd(4097, " "),
    }));
    expect(res.status).toBe(413);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("answers from the SOKY context with an allowlisted project link", async () => {
    const answer = "SOKY is a restaurant ordering prototype.";
    upstream.mockResolvedValueOnce(gemini(answer));
    const response = await ask();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      answer,
      links: [
        { label: "SOKY", href: "/projects/soky" },
        { label: "Contact César", href: "/#contact" },
      ],
    });
    const [url, options] = upstream.mock.calls[0];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent");
    expect(new Headers(options?.headers).get("x-goog-api-key")).toBe("test-only-key");
    const payload = JSON.parse(String(options?.body));
    expect(payload.contents).toEqual([{ role: "user", parts: [{ text: sample.message }] }]);
    expect(payload.systemInstruction.parts[0].text).toContain("Current page: SOKY");
    expect(options?.redirect).toBe("error");
    expect(options?.body).not.toContain("test-only-key");
  });

  it("responds in Spanish with the public professional role and localized links", async () => {
    const answer = "César Bastidas es desarrollador Full Stack.";
    upstream.mockResolvedValueOnce(gemini(answer));
    const response = await ask({ locale: "es", pathname: "/es", message: "¿Cuál es el rol profesional de César?" });
    expect(await response.json()).toEqual({
      answer,
      links: [
        { label: "Sobre César", href: "/es#about" },
        { label: "Archivo de proyectos", href: "/es/projects" },
        { label: "Contactar a César", href: "/es#contact" },
      ],
    });
    const request = JSON.parse(String(upstream.mock.calls[0][1]?.body));
    expect(request.systemInstruction.parts[0].text).toContain("Answer in Spanish");
    expect(request.systemInstruction.parts[0].text).toContain("Desarrollador Full Stack");
  });

  it("uses only a fixed page label when the pathname is unknown", async () => {
    upstream.mockResolvedValueOnce(gemini("See the portfolio archive."));
    expect((await ask({ ...sample, pathname: "/projects/DO-NOT-FORWARD-this" })).status).toBe(200);
    const [, options] = upstream.mock.calls[0];
    expect(options?.body).not.toContain("DO-NOT-FORWARD");
  });

  it.each([
    "NOT_IN_PORTFOLIO",
    "Visit https://untrusted.test",
    "Read [this link](/private)",
    "x".repeat(1201),
  ])("replaces off-topic or unsafe provider output with fixed guidance", async (providerText) => {
    upstream.mockResolvedValueOnce(gemini(providerText));
    const response = await ask({ ...sample, message: "Explain the weather in London" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      answer: "I can help with César’s background, SOKY, and Mojito. For other questions, contact César directly.",
      links: [{ label: "Contact César", href: "/#contact" }],
    });
  });

  it("hides provider failure details", async () => {
    upstream.mockResolvedValueOnce(new Response("Sensitive provider error", { status: 429 }));
    const response = await ask();
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "unavailable" });
  });

  it("bounds the provider response body", async () => {
    upstream.mockResolvedValueOnce(new Response("x".repeat(16385)));
    expect((await ask()).status).toBe(502);
  });

  it("aborts a slow provider call", async () => {
    vi.useFakeTimers();
    upstream.mockImplementationOnce(async (_url, options) => new Promise((_resolve, reject) => {
      options?.signal?.addEventListener("abort", () => reject(options.signal?.reason), { once: true });
    }));
    const result = ask();
    await vi.advanceTimersByTimeAsync(10000);
    expect((await result).status).toBe(504);
  });
});
