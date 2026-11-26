import type { Locale } from "../i18n/locales";

export type LocalizedText = Readonly<Record<Locale, string>>;

export type EvidenceKind = "demo" | "repository" | "screenshot" | "document";

export type EvidenceItem = Readonly<{
  id: string;
  kind: EvidenceKind;
  locale?: Locale;
  label: LocalizedText;
  href: string;
}>;

export type EvidenceList = readonly [EvidenceItem, ...EvidenceItem[]];

type PublicContentBase = Readonly<{
  id: string;
  evidence: EvidenceList;
}>;

export type ProfileContent = PublicContentBase &
  Readonly<{
    name: LocalizedText;
    role: LocalizedText;
    summary: LocalizedText;
  }>;

export type CapabilityProjectId = "soky" | "mojito" | "teslo-shop" | "teslo-backend" | "teslo-wss" | "fitness-tracker" | "portfolio-v3";

export type CapabilityEvidence = Readonly<{
  projectId: CapabilityProjectId;
  label: LocalizedText;
  detail: LocalizedText;
}>;

export type CapabilityFigureKind =
  | "interface-anatomy"
  | "system-architecture"
  | "connected-systems"
  | "motion-study"
  | "quality-gates";

export type CapabilityFigure = Readonly<{
  kind: CapabilityFigureKind;
  title: LocalizedText;
  reference: LocalizedText;
}>;

export type DossierLink = Readonly<{ label: LocalizedText; href: string }>;

export type DossierCapabilityEvidence = CapabilityEvidence & Readonly<{
  status?: LocalizedText;
  links: readonly DossierLink[];
  attribution?: LocalizedText;
}>;

export type DossierEngineeringDecision = Readonly<{
  title: LocalizedText;
  description: LocalizedText;
  benefit: LocalizedText;
  tradeOff: LocalizedText;
  source?: DossierLink;
}>;

export type CapabilityContent = Readonly<{
  id: string;
  chapter: string;
  title: LocalizedText;
  headline: LocalizedText;
  primaryStack: readonly string[];
  figure: CapabilityFigure;
  perspective: LocalizedText;
  competencies: readonly Readonly<{ title: LocalizedText; detail: LocalizedText }>[];
  technologies: readonly string[];
  primaryEvidence: DossierCapabilityEvidence & Readonly<{ status: LocalizedText }>;
  decision: DossierEngineeringDecision;
  relatedWork: readonly DossierCapabilityEvidence[];
  focus: LocalizedText;
}>;

export type ProjectContent = PublicContentBase &
  Readonly<{
    name: LocalizedText;
    summary: LocalizedText;
    contribution: LocalizedText;
  }>;
