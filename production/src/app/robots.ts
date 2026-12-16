import type { MetadataRoute } from "next";
import { getSiteOrigin, indexingEnabled } from "@/lib/portfolio-seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: indexingEnabled() ? new URL("/sitemap.xml", getSiteOrigin()).href : undefined,
  };
}
