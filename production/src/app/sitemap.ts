import type { MetadataRoute } from "next";
import { projects, isPublicCaseStudy } from "@/features/projects/registry";
import { getSiteOrigin, indexingEnabled, routeLanguages, type PublicRoute } from "@/lib/portfolio-seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteOrigin();
  if (!origin || !indexingEnabled()) return [];
  const routes: PublicRoute[] = [{ kind: "home" }, { kind: "archive" }];
  for (const { slug } of projects) {
    if (isPublicCaseStudy(slug)) routes.push({ kind: "case", slug });
  }
  return routes.flatMap((route) => {
    const languages = routeLanguages(origin, route);
    return [languages.en, languages.es].map((url) => ({ url, alternates: { languages } }));
  });
}
