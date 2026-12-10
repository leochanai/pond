import { SOURCES } from "@pond/schema/source-ids";
import { EXTERNAL_SOURCE_IDS, sourceLabel } from "@pond/schema/sources";
import { isWatchableSource, watchSourceLabel } from "@pond/schema/watches";
import { FILE_MENU_DUPLICATES_LABELS } from "../file-menu";
import { LIBRARY_MENU_LABELS } from "../library-menu";
import { sourcesSubmenu } from "../sources-menu";
import type { AppMenuContext, AppMenuItem } from "./types";

export function buildLibrarySection(context: AppMenuContext): AppMenuItem {
  const { accelerator, sendMenuAction } = context;

  return {
    label: context.t("Library"),
    submenu: [
      {
        label: context.t(LIBRARY_MENU_LABELS[0]),
        click: sendMenuAction("library.new"),
      },
      {
        label: context.t(LIBRARY_MENU_LABELS[1]),
        click: sendMenuAction("library.open"),
      },
      {
        label: context.t(LIBRARY_MENU_LABELS[2]),
        click: context.connectToServer,
      },
      { type: "separator" },
      {
        label: context.t(LIBRARY_MENU_LABELS[3]),
        click: context.revealLibrary,
      },
      {
        label: context.t(LIBRARY_MENU_LABELS[4]),
        click: sendMenuAction("library.move"),
      },
      { type: "separator" },
      {
        label: context.t("Sync"),
        submenu: sourcesSubmenu({
          accelerator,
          sendMenuAction,
          t: context.t,
        }),
      },
      {
        label: context.t("New Source"),
        submenu: EXTERNAL_SOURCE_IDS.map((source) => ({
          label: sourceLabel(source),
          click: sendMenuAction(`library.connect-${source}`),
        })),
      },
      {
        label: context.t("New Watch"),
        submenu: SOURCES.filter(isWatchableSource).map((source) => ({
          label: watchSourceLabel(source),
          click: sendMenuAction(`library.watch-${source}`),
        })),
      },
      { type: "separator" },
      {
        label: context.t("Find Duplicates"),
        submenu: [
          {
            label: context.t(FILE_MENU_DUPLICATES_LABELS[0]),
            click: sendMenuAction("library.find-duplicates-all"),
          },
          {
            label: context.t(FILE_MENU_DUPLICATES_LABELS[1]),
            click: sendMenuAction("library.find-duplicates-list"),
          },
          {
            label: context.t(FILE_MENU_DUPLICATES_LABELS[2]),
            click: sendMenuAction("library.find-duplicates-selected"),
          },
        ],
      },
      {
        label: context.t(LIBRARY_MENU_LABELS[5]),
        accelerator: accelerator("library.rescan"),
        registerAccelerator: false,
        click: context.rescanLibrary,
      },
      {
        label: context.t(LIBRARY_MENU_LABELS[6]),
        click: context.reloadLibrary,
      },
      {
        label: context.t(LIBRARY_MENU_LABELS[7]),
        click: context.verifyLibrary,
      },
      { type: "separator" },
      {
        label: context.t(LIBRARY_MENU_LABELS[8]),
        click: sendMenuAction("library.backup"),
      },
      {
        label: context.t(LIBRARY_MENU_LABELS[9]),
        click: sendMenuAction("library.restore"),
      },
      {
        label: context.t(LIBRARY_MENU_LABELS[10]),
        click: sendMenuAction("library.merge"),
      },
      { type: "separator" },
      {
        label: context.t(LIBRARY_MENU_LABELS[11]),
        accelerator: accelerator("trash.empty"),
        registerAccelerator: false,
        click: sendMenuAction("trash.empty"),
      },
      {
        label: context.t(LIBRARY_MENU_LABELS[12]),
        click: sendMenuAction("trash.restore-all"),
      },
    ],
  };
}
