import type { Locale } from "@/i18n";
import type { ContactIntent } from "./contact-fields";

// Preserve the contact information already displayed in Polish 06.
// Confirm these destinations before public deployment.
export const contactChannels = {
  email: "bastidas.dcesar@gmail.com",
  links: [
    { brand: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/cesarbastidas-dev/" },
    { brand: "github", label: "GitHub", href: "https://github.com/CB2104" },
    { brand: "instagram", label: "Instagram", href: "https://www.instagram.com/cesar.dan21/" },
  ],
} as const;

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
  website: string;
  sendAction: string;
  retryAction: string;
  sending: string;
  dismissNotice: string;
  sent: string;
  invalid: string;
  rateLimited: string;
  unavailable: string;
  failed: string;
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
    website: "Company website",
    sendAction: "Send message",
    retryAction: "Try again",
    sending: "Sending…",
    dismissNotice: "Dismiss notification",
    sent: "Message sent. Thanks for getting in touch.",
    invalid: "Check your name, email address and message, then try again.",
    rateLimited: "Please wait a moment and try again.",
    unavailable: "The form is temporarily unavailable. You can use the direct email link.",
    failed: "I couldn’t confirm delivery. Try again or use the direct email link.",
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
    website: "Sitio web de la empresa",
    sendAction: "Enviar mensaje",
    retryAction: "Reintentar",
    sending: "Enviando…",
    dismissNotice: "Cerrar notificación",
    sent: "Mensaje enviado. Gracias por escribirme.",
    invalid: "Revisa tu nombre, correo electrónico y mensaje, e inténtalo de nuevo.",
    rateLimited: "Espera un momento y vuelve a intentarlo.",
    unavailable: "El formulario no está disponible en este momento. Puedes usar el enlace de correo directo.",
    failed: "No se pudo confirmar el envío. Inténtalo de nuevo o usa el enlace de correo directo.",
  },
} satisfies Record<Locale, ContactCopy>;
