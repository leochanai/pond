import type { AppMenuContext, AppMenuItem } from "./types";

const FILTERS = [
  ["Color", "color"],
  ["Date Saved", "savedAt"],
  ["Folder", "folder"],
  ["Rating", "rating"],
  ["Shape", "shape"],
  ["Tag", "tags"],
  ["Type", "type"],
  ["Format", "format"],
  ["File Size", "fileSize"],
  ["Resolution", "width"],
  ["Duration", "duration"],
  ["Annotation", "caption"],
  ["Note", "note"],
  ["URL", "url"],
  ["BPM", "bpm"],
  ["Camera", "cameraModel"],
  ["Font", "fontFamily"],
] as const;

export function buildViewSection(context: AppMenuContext): AppMenuItem {
  const { accelerator, sendMenuAction } = context;

  return {
    label: context.t("View"),
    submenu: [
      {
        label: context.t("Waterfall"),
        accelerator: accelerator("view.layout-waterfall"),
        registerAccelerator: false,
        click: sendMenuAction("view.layout.waterfall"),
      },
      {
        label: context.t("Grid"),
        accelerator: accelerator("view.layout-grid"),
        registerAccelerator: false,
        click: sendMenuAction("view.layout.grid"),
      },
      {
        label: context.t("Justified"),
        accelerator: accelerator("view.layout-justified"),
        registerAccelerator: false,
        click: sendMenuAction("view.layout.justified"),
      },
      {
        label: context.t("List"),
        accelerator: accelerator("view.layout-list"),
        registerAccelerator: false,
        click: sendMenuAction("view.layout.list"),
      },
      {
        label: context.t("Cycle Layout"),
        accelerator: accelerator("view.layout-cycle"),
        registerAccelerator: false,
        click: sendMenuAction("view.layout.cycle"),
      },
      {
        label: context.t("Random"),
        click: sendMenuAction("view.random"),
      },
      { type: "separator" },
      {
        label: context.t("Toggle Sidebar"),
        accelerator: accelerator("view.sidebar"),
        registerAccelerator: false,
        click: sendMenuAction("view.sidebar.toggle"),
      },
      {
        label: context.t("Toggle Details"),
        accelerator: accelerator("view.inspector"),
        registerAccelerator: false,
        click: sendMenuAction("view.inspector.toggle"),
      },
      { type: "separator" },
      {
        label: context.t("Toggle Filters"),
        click: sendMenuAction("find.filters.toggle"),
      },
      {
        label: context.t("Reset Filters"),
        click: sendMenuAction("find.filters.reset"),
      },
      {
        label: context.t("Filter By"),
        submenu: FILTERS.map(([label, field]) => ({
          label: context.t(label),
          click: sendMenuAction(`find.filter.${field}`),
        })),
      },
      { type: "separator" },
      {
        label: context.t("Show Subfolder Content"),
        click: sendMenuAction("view.subfolders.toggle"),
      },
      {
        label: context.t("Grayscale Overlay"),
        accelerator: accelerator("view.grayscale"),
        registerAccelerator: false,
        click: sendMenuAction("view.grayscale"),
      },
      { type: "separator" },
      {
        label: context.t("Zoom In"),
        accelerator: accelerator("view.zoom-in"),
        registerAccelerator: false,
        click: sendMenuAction("view.zoom-in"),
      },
      {
        label: context.t("Zoom Out"),
        accelerator: accelerator("view.zoom-out"),
        registerAccelerator: false,
        click: sendMenuAction("view.zoom-out"),
      },
      {
        label: context.t("Reset Zoom"),
        accelerator: accelerator("view.zoom-reset"),
        registerAccelerator: false,
        click: sendMenuAction("view.zoom-reset"),
      },
      { type: "separator" },
      {
        label: context.t("Appearance"),
        submenu: [
          {
            label: context.t("Light"),
            click: sendMenuAction("theme.light"),
          },
          {
            label: context.t("Dark"),
            click: sendMenuAction("theme.dark"),
          },
          {
            label: context.t("Match System"),
            click: sendMenuAction("theme.system"),
          },
        ],
      },
      { type: "separator" },
      { role: "togglefullscreen" },
    ],
  };
}
