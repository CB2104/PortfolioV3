import { afterEach, describe, expect, it, vi } from "vitest";
import { hasPortfolioRequestOrigin } from "./portfolio-request-origin";

const request = (url: string, origin: string, fetchSite = "same-origin", options = {}) =>
  new Request(url, { headers: { Origin: origin, "Sec-Fetch-Site": fetchSite, ...options } });

afterEach(() => vi.unstubAllEnvs());

describe("portfolio API request origins", () => {
  it("accepts a browser origin matching the request URL", () => {
    expect(hasPortfolioRequestOrigin(request("https://a.example/api/contact", "https://a.example"))).toBe(true);
  });
  it("accepts Next's loopback alias only on the same protocol and port", () => {
    expect(hasPortfolioRequestOrigin(request("http://localhost:3192/api/contact", "http://127.0.0.1:3192"))).toBe(true);
    expect(hasPortfolioRequestOrigin(request("http://localhost:3192/api/contact", "http://127.0.0.1:3000"))).toBe(false);
  });
  it("accepts local browser origins when the development server binds to all interfaces", () => {
    vi.stubEnv("NODE_ENV", "development");
    const target = "http://0.0.0.0:3000/api/contact";
    expect(hasPortfolioRequestOrigin(request(target, "http://localhost:3000"))).toBe(true);
    expect(hasPortfolioRequestOrigin(request(target, "http://127.0.0.1:3000"))).toBe(true);
    expect(hasPortfolioRequestOrigin(request(target, "http://localhost:3001"))).toBe(false);
    expect(hasPortfolioRequestOrigin(request(target, "https://localhost:3000"))).toBe(false);
    expect(hasPortfolioRequestOrigin(request(target, "http://other.example:3000"))).toBe(false);
    expect(hasPortfolioRequestOrigin(request(target, "http://localhost:3000", "cross-site"))).toBe(false);

    vi.stubEnv("NODE_ENV", "production");
    expect(hasPortfolioRequestOrigin(request(target, "http://localhost:3000"))).toBe(false);
  });
  it("rejects cross-site browser requests even if their origin matches", () => {
    expect(hasPortfolioRequestOrigin(request("https://a.example/api/chat", "https://a.example", "cross-site"))).toBe(false);
  });
  it("uses the configured site origin behind an internal proxy and ignores raw forwarding headers", () => {
    vi.stubEnv("PORTFOLIO_SITE_URL", "https://a.example");
    const target = "http://n/api/chat";
    expect(hasPortfolioRequestOrigin(request(target, "https://a.example"))).toBe(true);
    expect(hasPortfolioRequestOrigin(request(target, "https://other.example", "same-origin", {
      "X-Forwarded-Proto": "https", "X-Forwarded-Host": "other.example", Host: "other.example",
    }))).toBe(false);
  });
  it("uses a trusted Vercel preview hostname only when the platform is active", () => {
    vi.stubEnv("VERCEL_URL", "portfolio-preview.vercel.app");
    const input = request("http://n/api/chat", "https://portfolio-preview.vercel.app");
    vi.stubEnv("VERCEL", "");
    expect(hasPortfolioRequestOrigin(input)).toBe(false);
    vi.stubEnv("VERCEL", "1");
    expect(hasPortfolioRequestOrigin(input)).toBe(true);
  });
});
