import "server-only";

import type { Locale } from "@/i18n";
import { ChatLauncher } from "./ChatLauncher";
import { getChatConfig } from "./chat-provider.server";

export function PortfolioChat({ locale }: { locale: Locale }) {
  if (!getChatConfig()) return null;
  return <ChatLauncher locale={locale} />;
}
