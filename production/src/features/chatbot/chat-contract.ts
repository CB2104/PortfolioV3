import type { Locale } from "@/i18n";

export const MAX_CHAT_MESSAGE_LENGTH = 700;

export type ChatQuestion = { locale: Locale; pathname: string; message: string };

export type ChatLink = { label: string; href: string };

export type ChatReply = { answer: string; links: ChatLink[] };
