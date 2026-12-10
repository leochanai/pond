import type { MenuActionId } from "../../shared/constants";
import type { AppMenuContext, AppMenuItem } from "./types";

const RATINGS = [
  ["No Rating", 0],
  ["1 Star", 1],
  ["2 Stars", 2],
  ["3 Stars", 3],
  ["4 Stars", 4],
  ["5 Stars", 5],
] as const;

export function buildOrganizeSection(context: AppMenuContext): AppMenuItem {
  const { accelerator, sendMenuAction } = context;
  return {
    label: context.t("Organize"),
    submenu: [
      {
        label: context.t("Rating"),
        submenu: RATINGS.map(([label, rating]) => ({
          label: context.t(label),
          accelerator: accelerator(`save.rate-${rating}`),
          registerAccelerator: false,
          click: sendMenuAction(
            `organize.rating.${rating}` satisfies MenuActionId,
          ),
        })),
      },
      {
        label: context.t("Favorite"),
        accelerator: accelerator("save.favorite"),
        registerAccelerator: false,
        click: sendMenuAction("organize.favorite"),
      },
      { type: "separator" },
      {
        label: context.t("Add to Folders"),
        accelerator: accelerator("save.assign-folders"),
        registerAccelerator: false,
        click: sendMenuAction("organize.add-to-folders"),
      },
      {
        label: context.t("Add to Multiple Folders"),
        accelerator: accelerator("save.assign-multiple-folders"),
        registerAccelerator: false,
        click: sendMenuAction("organize.add-to-multiple-folders"),
      },
      {
        label: context.t("Add to Recent Folder"),
        accelerator: accelerator("save.add-to-recent-folder"),
        registerAccelerator: false,
        click: sendMenuAction("organize.add-to-recent-folder"),
      },
      {
        label: context.t("Add to Last Used Folder"),
        accelerator: accelerator("save.add-to-last-folder"),
        registerAccelerator: false,
        click: sendMenuAction("organize.add-to-last-folder"),
      },
      {
        label: context.t("Remove from Current Folder"),
        click: sendMenuAction("save.remove-current-folder"),
      },
      { type: "separator" },
      {
        label: context.t("Add Tags"),
        accelerator: accelerator("save.add-tag"),
        registerAccelerator: false,
        click: sendMenuAction("organize.add-tag"),
      },
      {
        label: context.t("Copy Tags"),
        accelerator: accelerator("save.copy-tags"),
        registerAccelerator: false,
        click: sendMenuAction("organize.copy-tags"),
      },
      {
        label: context.t("Paste Tags"),
        accelerator: accelerator("save.paste-tags"),
        registerAccelerator: false,
        click: sendMenuAction("organize.paste-tags"),
      },
      {
        label: context.t("Clear Tags"),
        click: sendMenuAction("organize.clear-tags"),
      },
      { type: "separator" },
      {
        label: context.t("Mark Processed"),
        accelerator: accelerator("save.mark-processed"),
        registerAccelerator: false,
        click: sendMenuAction("organize.mark-processed"),
      },
      {
        label: context.t("Snooze"),
        accelerator: accelerator("save.snooze"),
        registerAccelerator: false,
        click: sendMenuAction("organize.snooze"),
      },
    ],
  };
}
