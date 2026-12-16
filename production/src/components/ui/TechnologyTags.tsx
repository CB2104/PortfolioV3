import Image from "next/image";
import { Boxes, Network, Palette, Tag, Check, type LucideIcon } from "lucide-react";
import type { Locale } from "@/i18n";
import styles from "./TechnologyTags.module.css";

const brandIcons = new Map(Object.entries({
  "next.js": "nextjs",
  react: "react",
  typescript: "typescript",
  "tailwind css": "tailwind-css",
  gsap: "gsap",
  "three.js": "threejs",
  vite: "vite",
  "socket.io": "socket-io",
  nestjs: "nestjs",
  postgresql: "postgresql",
  typeorm: "typeorm",
  "tanstack query": "tanstack-query",
  "react query": "tanstack-query",
  javascript: "javascript",
  html: "html",
  css: "css",
  zustand: "zustand",
  "node.js": "nodejs",
  "gemini api": "gemini",
  vitest: "vitest",
  git: "git",
  motion: "motion",
  playwright: "playwright",
}));

const fallbackIcons = new Map<string, LucideIcon>(Object.entries({
  "css modules": Palette,
  rest: Network,
  webgl: Boxes, "creative coding": Boxes,
}));

export function TechnologyTags({
  technologies,
  locale,
  highlighted = [],
}: {
  technologies: readonly string[];
  locale: Locale;
  highlighted?: readonly string[];
}) {
  if (technologies.length === 0) return null;

  return (
    <ul className={styles.list} role="list" aria-label={locale === "en" ? "Technologies" : "Tecnologías"}>
      {technologies.map(technology => {
        const key = technology.toLowerCase();
        const brand = brandIcons.get(key);
        const FallbackIcon = fallbackIcons.get(key) ?? Tag;
        const matches = highlighted.includes(technology);
        return (
          <li key={technology} className={styles.tag} data-highlighted={matches || undefined}>
            {brand ? (
              <Image
                src={`/icons/technologies/${brand}.svg`}
                alt=""
                width={14}
                height={14}
                unoptimized
                data-brand={brand}
              />
            ) : (
              <FallbackIcon aria-hidden="true" size={14} strokeWidth={1.6} />
            )}
            <span>{technology}</span>
            {matches && <Check aria-hidden="true" size={12} strokeWidth={2} />}
          </li>
        );
      })}
    </ul>
  );
}
