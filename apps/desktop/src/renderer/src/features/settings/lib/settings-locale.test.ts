import { zhCN } from "@shared/locale-catalogs/zh-CN";
import { describe, expect, it } from "vitest";
import { SETTINGS_SEARCH_INDEX } from "./search-index";

describe("settings copy in Simplified Chinese", () => {
  it("has a translation for every title, group, and section label", () => {
    const missing = new Set<string>();
    for (const entry of SETTINGS_SEARCH_INDEX) {
      for (const text of [entry.title, entry.sectionLabel, entry.groupTitle]) {
        if (text && !Object.hasOwn(zhCN, text)) missing.add(text);
      }
    }
    expect([...missing]).toEqual([]);
  });
});
