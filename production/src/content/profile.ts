import type { ProfileContent } from "./types";

export const profile: ProfileContent = {
  id: "cesar-bastidas",
  name: {
    es: "César Bastidas",
    en: "César Bastidas",
  },
  role: {
    es: "Desarrollador Full Stack",
    en: "Full Stack Developer",
  },
  summary: {
    es: "Disponible para una primera oportunidad profesional en desarrollo de software.",
    en: "Seeking a first professional opportunity in software development.",
  },
  evidence: [
    {
      id: "cv-es",
      kind: "document",
      locale: "es",
      label: {
        es: "Ver CV",
        en: "View CV",
      },
      href: "/cv/CV-CesarBastidas-ES.pdf",
    },
    {
      id: "cv-en",
      kind: "document",
      locale: "en",
      label: {
        es: "Ver CV",
        en: "View CV",
      },
      href: "/cv/CV-CesarBastidas-EN.pdf",
    },
  ],
};
