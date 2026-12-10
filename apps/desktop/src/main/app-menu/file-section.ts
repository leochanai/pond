import {
  FILE_MENU_EXPORT_LABELS,
  FILE_MENU_IMPORT_LABELS,
  FILE_MENU_NEW_LABELS,
} from "../file-menu";
import type { AppMenuContext, AppMenuItem } from "./types";

export function buildFileSection(context: AppMenuContext): AppMenuItem {
  const { accelerator, sendMenuAction } = context;

  return {
    label: context.t("File"),
    submenu: [
      {
        label: context.t("New"),
        submenu: [
          {
            label: context.t(FILE_MENU_NEW_LABELS[0]),
            accelerator: accelerator("library.new-folder"),
            registerAccelerator: false,
            click: sendMenuAction("library.new-folder"),
          },
          {
            label: context.t(FILE_MENU_NEW_LABELS[1]),
            click: sendMenuAction("library.new-smart-folder"),
          },
          {
            label: context.t(FILE_MENU_NEW_LABELS[2]),
            click: sendMenuAction("library.new-smart-folder-group"),
          },
          {
            label: context.t(FILE_MENU_NEW_LABELS[3]),
            click: sendMenuAction("library.auto-import-folder"),
          },
          { type: "separator" },
          {
            label: context.t(FILE_MENU_NEW_LABELS[4]),
            accelerator: accelerator("library.new-note"),
            registerAccelerator: false,
            click: sendMenuAction("library.new-note"),
          },
          { type: "separator" },
          {
            label: context.t("New Tag"),
            accelerator: accelerator("library.new-tag"),
            registerAccelerator: false,
            click: sendMenuAction("library.new-tag"),
          },
          {
            label: context.t("New Tag Group"),
            accelerator: accelerator("library.new-tag-group"),
            registerAccelerator: false,
            click: sendMenuAction("library.new-tag-group"),
          },
        ],
      },
      {
        label: context.t("Import"),
        submenu: [
          {
            label: context.t(FILE_MENU_IMPORT_LABELS[0]),
            accelerator: accelerator("library.import-files"),
            registerAccelerator: false,
            click: sendMenuAction("library.import-files"),
          },
          {
            label: context.t(FILE_MENU_IMPORT_LABELS[1]),
            accelerator: accelerator("library.import-folders"),
            registerAccelerator: false,
            click: sendMenuAction("library.import-folders"),
          },
          {
            label: context.t(FILE_MENU_IMPORT_LABELS[2]),
            accelerator: accelerator("library.import-links"),
            registerAccelerator: false,
            click: sendMenuAction("library.import-links"),
          },
          {
            label: context.t("Download Video or Audio"),
            accelerator: accelerator("library.download"),
            registerAccelerator: false,
            click: sendMenuAction("library.download"),
          },
          {
            label: context.t("Import from Clipboard"),
            click: sendMenuAction("library.import-clipboard"),
          },
          { type: "separator" },
          {
            label: context.t("Import Bookmarks"),
            click: sendMenuAction("library.import-bookmarks"),
          },
          {
            label: context.t("Import mymind"),
            click: sendMenuAction("library.import-mymind"),
          },
          {
            label: context.t("Import Zotero"),
            click: sendMenuAction("library.import-zotero"),
          },
          {
            label: context.t("Import Data Export"),
            click: sendMenuAction("library.import-data-export"),
          },
          {
            label: context.t("Import Page Assets"),
            click: sendMenuAction("library.import-page-assets"),
          },
          { type: "separator" },
          {
            label: context.t(FILE_MENU_IMPORT_LABELS[3]),
            click: sendMenuAction("library.import-eagle"),
          },
          {
            label: context.t(FILE_MENU_IMPORT_LABELS[4]),
            click: sendMenuAction("library.import-package"),
          },
        ],
      },
      {
        label: context.t("Export"),
        submenu: [
          {
            label: context.t(FILE_MENU_EXPORT_LABELS[0]),
            accelerator: accelerator("save.export"),
            registerAccelerator: false,
            click: sendMenuAction("save.export-files"),
          },
          {
            label: context.t(FILE_MENU_EXPORT_LABELS[1]),
            click: sendMenuAction("save.export-converted"),
          },
          { type: "separator" },
          {
            label: context.t(FILE_MENU_EXPORT_LABELS[2]),
            click: sendMenuAction("save.export-eagle-package"),
          },
          {
            label: context.t(FILE_MENU_EXPORT_LABELS[3]),
            click: sendMenuAction("save.export-pond-package"),
          },
          {
            label: context.t(FILE_MENU_EXPORT_LABELS[4]),
            click: sendMenuAction("save.export-csv"),
          },
        ],
      },
      { type: "separator" },
      {
        label: context.t("Open with Default App"),
        accelerator: accelerator("save.open"),
        registerAccelerator: false,
        click: sendMenuAction("save.open-with-default"),
      },
      {
        label: context.t("Open Original in Browser"),
        accelerator: accelerator("save.open-url"),
        registerAccelerator: false,
        click: sendMenuAction("save.open-original"),
      },
      {
        label: context.isMac
          ? context.t("Reveal in Finder")
          : context.t("Reveal in File Explorer"),
        accelerator: accelerator("save.reveal"),
        registerAccelerator: false,
        click: sendMenuAction("save.reveal"),
      },
      { type: "separator" },
      {
        label: context.t("Rename"),
        accelerator: accelerator("save.rename"),
        registerAccelerator: false,
        click: sendMenuAction("save.rename"),
      },
      {
        label: context.t("Refresh from Source"),
        accelerator: accelerator("save.refresh"),
        registerAccelerator: false,
        click: sendMenuAction("save.refresh"),
      },
      { type: "separator" },
      {
        label: context.t("Move to Trash"),
        accelerator: accelerator("save.trash"),
        registerAccelerator: false,
        click: sendMenuAction("save.trash"),
      },
      {
        label: context.t("Restore from Trash"),
        click: sendMenuAction("save.untrash"),
      },
      {
        label: context.t("Delete Forever"),
        accelerator: accelerator("save.delete-forever"),
        registerAccelerator: false,
        click: sendMenuAction("save.delete-forever"),
      },
      { type: "separator" },
      context.isMac
        ? {
            role: "close",
            label: context.t("Close Window"),
            accelerator: accelerator("app.close-window"),
          }
        : { role: "quit" },
    ],
  };
}
