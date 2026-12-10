import type { RecentMenuEntry } from "../../shared/constants";
import type { AppMenuContext, AppMenuItem } from "./types";

export function buildGoSection(context: AppMenuContext): AppMenuItem {
  const { accelerator, sendMenuAction } = context;

  return {
    label: context.t("Go"),
    submenu: [
      {
        label: context.t("Back"),
        accelerator: accelerator("nav.back"),
        registerAccelerator: false,
        click: sendMenuAction("history.back"),
      },
      {
        label: context.t("Forward"),
        accelerator: accelerator("nav.forward"),
        registerAccelerator: false,
        click: sendMenuAction("history.forward"),
      },
      { type: "separator" },
      {
        label: context.t("Inbox"),
        click: sendMenuAction("nav.inbox"),
      },
      {
        label: context.t("All Saves"),
        accelerator: accelerator("nav.library"),
        registerAccelerator: false,
        click: sendMenuAction("nav.library"),
      },
      {
        label: context.t("Uncategorized"),
        click: sendMenuAction("nav.uncategorized"),
      },
      {
        label: context.t("Untagged"),
        click: sendMenuAction("nav.untagged"),
      },
      {
        label: context.t("Tags"),
        click: sendMenuAction("nav.tags"),
      },
      { type: "separator" },
      {
        label: context.t("Sources"),
        accelerator: accelerator("nav.sources"),
        registerAccelerator: false,
        click: sendMenuAction("nav.sources"),
      },
      {
        label: context.t("Downloads"),
        accelerator: accelerator("nav.downloads"),
        registerAccelerator: false,
        click: sendMenuAction("nav.downloads"),
      },
      {
        label: context.t("Trash"),
        accelerator: accelerator("nav.trash"),
        registerAccelerator: false,
        click: sendMenuAction("nav.trash"),
      },
    ],
  };
}

export function buildHistorySection(
  context: AppMenuContext,
  recentEntries: Array<RecentMenuEntry>,
): AppMenuItem {
  return {
    label: context.t("History"),
    submenu:
      recentEntries.length === 0
        ? [{ label: context.t("No Recent Items"), enabled: false }]
        : [
            ...recentEntries.map((entry) => ({
              label: entry.title,
              click: context.openRecent(entry.id),
            })),
            { type: "separator" },
            {
              label: context.t("Clear History"),
              click: context.sendMenuAction("history.clear"),
            },
          ],
  };
}
