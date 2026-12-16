import { getSiteOrigin } from "./portfolio-seo";

const loopbackHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function hasPortfolioRequestOrigin(request: Request): boolean {
  const originHeader = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (!originHeader || (fetchSite !== null && fetchSite !== "same-origin")) return false;

  try {
    const origin = new URL(originHeader);
    const target = new URL(request.url);
    if (origin.origin !== originHeader || !["http:", "https:"].includes(origin.protocol)) return false;
    if (origin.origin === target.origin) return true;
    const localTarget = loopbackHosts.has(target.hostname) ||
      (process.env.NODE_ENV === "development" && target.hostname === "0.0.0.0");
    if (origin.protocol === target.protocol && origin.port === target.port &&
        loopbackHosts.has(origin.hostname) && localTarget) return true;
    if (fetchSite !== "same-origin") return false;
    if (origin.origin === getSiteOrigin()) return true;
    if (process.env.VERCEL !== "1" || origin.protocol !== "https:" || origin.port) return false;

    // Use platform-owned hostnames for previews. Raw forwarding headers are not trusted.
    return [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].some((host) => host === origin.hostname);
  } catch {
    return false;
  }
}
