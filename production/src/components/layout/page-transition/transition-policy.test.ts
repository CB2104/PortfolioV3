import { describe, expect, it } from "vitest";
import { shouldAnimateNavigation } from "./transition-policy";

describe("page transition policy", () => {
  const cases = [
    ["/", "/projects", true], ["/projects", "/#contact", true],
    ["/", "/projects/soky", true], ["/projects/soky", "/projects/fittrack", true],
    ["/es", "/es/projects", true], ["/es/projects/soky", "/es", true],
    ["/projects", "/projects/soky", false], ["/es/projects", "/es/projects/soky", false],
    ["/projects", "/projects?filter=react", false], ["/", "#work", false],
    ["/", "/#work", false], ["/", "/es", false], ["/es", "/", false],
    ["/", "https://example.com", false], ["/", "//example.com", false],
    ["/", "/\\example.com", false], ["/projects/", "/projects", false],
  ] as const;
  for (const [from, to, expected] of cases) {
    it(`${from} → ${to}`, () => expect(shouldAnimateNavigation(from, to)).toBe(expected));
  }
});
