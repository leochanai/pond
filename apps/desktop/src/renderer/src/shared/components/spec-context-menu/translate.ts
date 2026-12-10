import type { MenuItemSpec } from "@pond/ui";
import type { Translate } from "@shared/i18n";
import type { ReactNode } from "react";
import { z } from "zod";

const TextSchema = z.string();

function translateNode(node: ReactNode, t: Translate): ReactNode {
  const text = TextSchema.safeParse(node);
  return text.success ? t(text.data) : node;
}

/** Translates the visible labels of menu items after filtering, so search still matches the English keywords. */
export function translateMenuItems(
  items: ReadonlyArray<MenuItemSpec>,
  t: Translate,
): Array<MenuItemSpec> {
  return items.map((item) => translateItem(item, t));
}

function translateItem(item: MenuItemSpec, t: Translate): MenuItemSpec {
  switch (item.type) {
    case "separator":
    case "custom":
      return item;
    case "group":
      return {
        ...item,
        label:
          item.label === undefined ? undefined : translateNode(item.label, t),
        items: translateMenuItems(item.items, t),
      };
    case "submenu":
      return {
        ...item,
        label: translateNode(item.label, t),
        items: translateMenuItems(item.items, t),
      };
    case "radio":
      return {
        ...item,
        options: item.options.map((option) => ({
          ...option,
          label: translateNode(option.label, t),
        })),
      };
    default:
      return {
        ...item,
        label: translateNode(item.label, t),
        breadcrumb: item.breadcrumb?.map((crumb) => translateNode(crumb, t)),
      };
  }
}
