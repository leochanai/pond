import type { BrowserWindow } from "electron";
import type { RecentMenuEntry } from "../shared/constants";
import type { AppLocale } from "../shared/i18n";
import { resolveAppLocale } from "../shared/i18n";
import type { ShortcutPreferences } from "../shared/shortcuts";
import { applyAppMenu } from "./app-menu";
import { subscribePrefs } from "./core/prefs";
import { disableMenuActionImages } from "./lib/menu-action-images";
import { systemLocale } from "./lib/system-locale";

interface AppMenuDeps {
  focusedOrMain: () => BrowserWindow | null;
  locale: AppLocale;
  openLibraryWindow: () => Promise<void>;
  shortcuts: ShortcutPreferences;
}

const RECENTS_MENU_CAP = 12;

let activeDeps: AppMenuDeps | null = null;
let recentEntries: Array<RecentMenuEntry> = [];
let unsubscribePrefs: (() => void) | undefined;

export function setMenuRecents(entries: Array<RecentMenuEntry>): void {
  recentEntries = entries.slice(0, RECENTS_MENU_CAP);
  if (activeDeps) buildAndSetMenu(activeDeps);
}

export function installAppMenu(deps: AppMenuDeps): void {
  disableMenuActionImages();
  activeDeps = deps;
  unsubscribePrefs?.();
  let menuKey = JSON.stringify([deps.shortcuts, deps.locale]);
  unsubscribePrefs = subscribePrefs((prefs) => {
    if (!activeDeps) return;
    const locale = resolveAppLocale(prefs.preferences.locale, systemLocale());
    const nextKey = JSON.stringify([prefs.shortcuts, locale]);
    if (nextKey === menuKey) return;
    menuKey = nextKey;
    activeDeps = {
      ...activeDeps,
      locale,
      shortcuts: prefs.shortcuts,
    };
    buildAndSetMenu(activeDeps);
  });
  buildAndSetMenu(deps);
}

function buildAndSetMenu(deps: AppMenuDeps): void {
  applyAppMenu(deps, recentEntries);
}
