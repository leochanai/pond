import { zhCN } from "./locale-catalogs/zh-CN";

/** Languages the app ships. English is the source text, so it needs no catalog. */
export type AppLocale = "en" | "zh-CN";

/** The stored preference. `system` follows the OS language. */
export type LocalePreference = "system" | AppLocale;

const CATALOGS: Record<AppLocale, Readonly<Record<string, string>>> = {
  en: {},
  "zh-CN": zhCN,
};

/** Maps the stored preference and the OS locale tag to a shipped language. */
export function resolveAppLocale(
  preference: LocalePreference,
  systemLocale: string | undefined,
): AppLocale {
  if (preference !== "system") return preference;
  return systemLocale?.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
}

/**
 * Looks up English source text in the locale's catalog. Missing entries fall
 * back to English, so a string never disappears from the UI. `{name}` tokens
 * are filled from `values`.
 */
export type Translate = (
  text: string,
  values?: Readonly<Record<string, string | number>>,
) => string;

export function createTranslator(locale: AppLocale): Translate {
  const catalog = CATALOGS[locale];
  return (text, values) => {
    const message = catalog[text] ?? text;
    if (!values) return message;
    return message.replaceAll(
      /\{([A-Za-z][A-Za-z0-9]*)\}/g,
      (token: string, name: string) => {
        const value = values[name];
        return value === undefined ? token : String(value);
      },
    );
  };
}
