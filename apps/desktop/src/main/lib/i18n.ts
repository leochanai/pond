import { createTranslator, resolveAppLocale } from "../../shared/i18n";
import type { LocalePreference } from "../../shared/i18n";
import { systemLocale } from "./system-locale";

let preference: LocalePreference = "system";

/** Keeps main-process copy in step with Settings › Language. */
export function setMainLocalePreference(next: LocalePreference): void {
  preference = next;
}

/** Translates product copy in the main process, such as dialogs, menus and errors. */
export function tMain(
  text: string,
  values?: Readonly<Record<string, string | number>>,
): string {
  return createTranslator(resolveAppLocale(preference, systemLocale()))(
    text,
    values,
  );
}
