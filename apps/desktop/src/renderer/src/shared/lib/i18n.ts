import { createTranslator, resolveAppLocale } from "@shared/i18n";
import type { LocalePreference, Translate } from "@shared/i18n";
import type { ReactNode } from "react";
import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";
import {
  getPrefsSnapshot,
  subscribePrefsSnapshot,
} from "@/shared/state/prefs-store";

/** Reads the saved language without starting a settings load, so any screen can translate. */
function useLocalePreference(): LocalePreference {
  const prefs = useSyncExternalStore(
    subscribePrefsSnapshot,
    getPrefsSnapshot,
    () => null,
  );
  return prefs?.preferences.locale ?? "system";
}

/** Returns a translator for the locale the user chose in Settings › Language. */
export function useTranslate(): Translate {
  const preference = useLocalePreference();
  return useMemo(
    () => createTranslator(resolveAppLocale(preference, navigator.language)),
    [preference],
  );
}

const TextSchema = z.string();

/** Translates copy that a config may pass as text, and leaves React nodes unchanged. */
export function useTranslateNode(): (node: ReactNode) => ReactNode {
  const t = useTranslate();
  return (node) => {
    const text = TextSchema.safeParse(node);
    return text.success ? t(text.data) : node;
  };
}

/** For code outside React, such as notifications, that translates at the moment it runs. */
export function translateNow(
  text: string,
  values?: Readonly<Record<string, string | number>>,
): string {
  const preference = getPrefsSnapshot()?.preferences.locale ?? "system";
  return createTranslator(resolveAppLocale(preference, navigator.language))(
    text,
    values,
  );
}
