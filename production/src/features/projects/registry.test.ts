import { describe, expect, it } from "vitest";
import { locales } from "@/i18n";
import { caseStudies } from "./case-studies";
import { selectedWorkPreviewCopy } from "./project-preview-copy";
import { isPublicCaseStudy, projects } from "./registry";

const caseStudyProjects = projects.filter((project) => isPublicCaseStudy(project.slug));
const placeholderPattern = /placeholder|marcador|lorem|todo|tbd/i;

describe("projects registry", () => {
  it("has unique slugs", () => {
    const slugs = projects.map((project) => project.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("only links to https GitHub repositories", () => {
    for (const project of projects) {
      expect(project.repositories.length, project.slug).toBeGreaterThan(0);
      for (const repository of project.repositories) {
        expect(repository, project.slug).toMatch(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/);
      }
    }
  });

  it("gives every case study a poster", () => {
    for (const project of caseStudyProjects) {
      expect(project.poster?.src, project.slug).toBeTruthy();
    }
  });

  it("keeps Selected Work ids inside the registry", () => {
    for (const locale of locales) {
      for (const preview of selectedWorkPreviewCopy[locale].projects) {
        expect(projects.some((project) => project.slug === preview.id), preview.id).toBe(true);
      }
    }
  });
});

describe("case study copy", () => {
  it("exists exactly for projects marked as case studies", () => {
    expect(Object.keys(caseStudies).sort()).toEqual(caseStudyProjects.map((project) => project.slug).sort());
  });

  it.each(caseStudyProjects.map((project) => project.slug))("%s is complete in every locale", (slug) => {
    const copy = caseStudies[slug];
    expect(copy).toBeDefined();
    if (!copy) return;

    for (const locale of locales) {
      const study = copy[locale];
      const text = [
        study.intent, study.roleLabel, study.context, study.contribution, study.evidence,
        study.repositoryLabel, study.posterCaption, study.status, study.credits,
      ];
      for (const value of text) expect(value.trim(), `${slug}/${locale}`).not.toBe("");

      expect(study.scope.built.length, `${slug}/${locale} built`).toBeGreaterThan(0);
      expect(study.scope.notBuilt.length, `${slug}/${locale} notBuilt`).toBeGreaterThan(0);
      expect(study.decisions.length, `${slug}/${locale} decisions`).toBeGreaterThan(0);
      for (const decision of study.decisions) {
        expect(decision.title.trim()).not.toBe("");
        expect(decision.description.trim()).not.toBe("");
        if (decision.tradeoff !== undefined) expect(decision.tradeoff).not.toMatch(placeholderPattern);
      }
    }
  });

  it.each(caseStudyProjects.map((project) => project.slug))("%s has translation parity", (slug) => {
    const copy = caseStudies[slug];
    if (!copy) throw new Error(`Missing copy for ${slug}`);
    const [first, ...rest] = locales.map((locale) => copy[locale]);
    if (!first) throw new Error("No locales configured");
    for (const other of rest) {
      expect(other.decisions.length).toBe(first.decisions.length);
      expect(other.scope.built.length).toBe(first.scope.built.length);
      expect(other.scope.notBuilt.length).toBe(first.scope.notBuilt.length);
      expect(other.decisions.map((d) => d.tradeoff !== undefined)).toEqual(first.decisions.map((d) => d.tradeoff !== undefined));
    }
  });
});
