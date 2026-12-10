import type { MenuActionId } from "../../shared/constants";
import type { AppMenuContext, AppMenuItem } from "./types";

const REVERSE_IMAGE_ENGINES = [
  ["Google Lens", "google-lens"],
  ["Bing", "bing"],
  ["Yandex", "yandex"],
  ["TinEye", "tineye"],
  ["SauceNAO", "saucenao"],
  ["Baidu", "baidu"],
  ["Sogou", "sogou"],
] as const;

export function buildEditSection(
  context: AppMenuContext,
  settingsItem: AppMenuItem,
): AppMenuItem {
  const { accelerator, sendMenuAction } = context;

  return {
    label: context.t("Edit"),
    submenu: [
      {
        label: context.t("Undo"),
        accelerator: "CmdOrCtrl+Z",
        click: context.edit.undo,
      },
      {
        label: context.t("Redo"),
        accelerator: "CmdOrCtrl+Shift+Z",
        click: context.edit.redo,
      },
      { type: "separator" },
      {
        label: context.t("Cut"),
        accelerator: "CmdOrCtrl+X",
        click: context.edit.cut,
      },
      {
        label: context.t("Copy"),
        accelerator: "CmdOrCtrl+C",
        click: context.edit.copy,
      },
      {
        label: context.t("Paste"),
        accelerator: "CmdOrCtrl+V",
        click: context.edit.paste,
      },
      {
        label: context.t("Select All"),
        accelerator: "CmdOrCtrl+A",
        registerAccelerator: false,
        click: context.edit.selectAll,
      },
      { type: "separator" },
      {
        label: context.t("Select All Saves"),
        accelerator: accelerator("grid.select-all"),
        registerAccelerator: false,
        click: sendMenuAction("selection.select-all"),
      },
      {
        label: context.t("Deselect All"),
        accelerator: accelerator("grid.clear"),
        registerAccelerator: false,
        click: sendMenuAction("selection.clear"),
      },
      {
        label: context.t("Invert Selection"),
        click: sendMenuAction("selection.invert"),
      },
      { type: "separator" },
      {
        label: context.t("Copy Save"),
        submenu: [
          {
            label: context.t("Copy Image or Video"),
            accelerator: accelerator("save.copy-image"),
            registerAccelerator: false,
            click: sendMenuAction("save.copy-media"),
          },
          {
            label: context.t("Copy URL"),
            accelerator: accelerator("save.copy-url"),
            registerAccelerator: false,
            click: sendMenuAction("save.copy-url"),
          },
          {
            label: context.t("Copy Pond Link"),
            click: sendMenuAction("save.copy-pond-link"),
          },
          {
            label: context.t("Copy Name"),
            click: sendMenuAction("save.copy-name"),
          },
          {
            label: context.t("Copy File Path"),
            click: sendMenuAction("save.copy-file-path"),
          },
          {
            label: context.t("Copy Save ID"),
            accelerator: accelerator("save.copy-id"),
            registerAccelerator: false,
            click: sendMenuAction("save.copy-id"),
          },
        ],
      },
      { type: "separator" },
      {
        label: context.t("Search Current View"),
        accelerator: accelerator("library.find"),
        registerAccelerator: false,
        click: sendMenuAction("find.search"),
      },
      {
        label: context.t("Search All Saves"),
        click: sendMenuAction("find.search-all"),
      },
      {
        label: context.t("Search Pond"),
        accelerator: accelerator("library.search"),
        registerAccelerator: false,
        click: sendMenuAction("library.search"),
      },
      {
        label: context.t("Search by Image"),
        submenu: [
          {
            label: context.t("Similar Saves"),
            click: sendMenuAction("find.visual-search"),
          },
          { type: "separator" },
          ...REVERSE_IMAGE_ENGINES.map(([label, engine]) => ({
            label: context.t(label),
            click: sendMenuAction(
              `find.reverse-image.${engine}` satisfies MenuActionId,
            ),
          })),
        ],
      },
      ...(!context.isMac ? [{ type: "separator" as const }, settingsItem] : []),
    ],
  };
}
