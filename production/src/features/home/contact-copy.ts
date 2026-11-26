import type { Locale } from "../../i18n/locales";

// Preserve the contact information already displayed in Polish 06.
// Confirm these destinations before public deployment.
export const contactChannels = {
  email: "bastidas.dcesar@gmail.com",
  links: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/cesarbastidas-dev/" },
    { label: "GitHub", href: "https://github.com/CB2104" },
  ],
} as const;

export const contactIntents = ["role", "project", "other"] as const;
export type ContactIntent = (typeof contactIntents)[number];

type ContactCopy = {
  title: string;
  availability: string;
  heading: string;
  intro: string;
  correspondence: string;
  copy: string;
  copied: string;
  copyError: string;
  messageTitle: string;
  intentLegend: string;
  intents: Record<ContactIntent, { label: string; placeholder: string }>;
  name: string;
  email: string;
  message: string;
  previewNotice: string;
  previewAction: string;
  previewResult: string;
};

export const contactCopy = {
  en: {
    title: "Contact",
    availability: "Open to opportunities",
    heading: "Let’s build something together.",
    intro: "Open to remote roles, freelance projects and meaningful collaborations.",
    correspondence: "Direct correspondence",
    copy: "Copy email",
    copied: "Email copied.",
    copyError: "Couldn’t copy. Please select the email address manually.",
    messageTitle: "New message",
    intentLegend: "I’m contacting you about",
    intents: {
      role: { label: "A role", placeholder: "Tell me about your team and the role…" },
      project: { label: "A project", placeholder: "Tell me about what you’d like to build…" },
      other: { label: "Other", placeholder: "Let’s start a conversation…" },
    },
    name: "Name",
    email: "Email",
    message: "Message",
    previewNotice: "Preview only — sending is not enabled. Use the direct email link to get in touch.",
    previewAction: "Preview message",
    previewResult: "The fields are valid. No message has been sent.",
  },
  es: {
    title: "Contacto",
    availability: "Abierto a oportunidades",
    heading: "Construyamos algo juntos.",
    intro: "Abierto a oportunidades remotas, proyectos freelance y colaboraciones que aporten valor.",
    correspondence: "Correspondencia directa",
    copy: "Copiar correo",
    copied: "Correo copiado.",
    copyError: "No se pudo copiar. Selecciona la dirección de correo manualmente.",
    messageTitle: "Nuevo mensaje",
    intentLegend: "Te contacto por",
    intents: {
      role: { label: "Una vacante", placeholder: "Cuéntame sobre tu equipo y la vacante…" },
      project: { label: "Un proyecto", placeholder: "Cuéntame qué te gustaría construir…" },
      other: { label: "Otro motivo", placeholder: "Empecemos una conversación…" },
    },
    name: "Nombre",
    email: "Correo electrónico",
    message: "Mensaje",
    previewNotice: "Vista previa: el envío aún no está habilitado. Utiliza el enlace de correo directo para contactarme.",
    previewAction: "Validar borrador",
    previewResult: "Los campos son válidos. No se ha enviado ningún mensaje.",
  },
} satisfies Record<Locale, ContactCopy>;
