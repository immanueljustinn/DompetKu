import type { DeepString, Locale } from "@/lib/i18n/types";
import { DEFAULT_LOCALE, resolveLocale } from "@/lib/i18n/types";
import { idMessages, type IdMessages } from "@/lib/i18n/messages/id";
import { enMessages } from "@/lib/i18n/messages/en";

export type Messages = DeepString<IdMessages>;

export const MESSAGES: Record<Locale, Messages> = {
  id: idMessages,
  en: enMessages,
};

export function getMessages(locale: Locale = DEFAULT_LOCALE): Messages {
  return MESSAGES[resolveLocale(locale)];
}

export * from "@/lib/i18n/types";
