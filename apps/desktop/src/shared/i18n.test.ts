import { describe, expect, it } from "vitest";
import { createTranslator, resolveAppLocale } from "./i18n";

describe("resolveAppLocale", () => {
  it("uses an explicit preference over the system language", () => {
    expect(resolveAppLocale("en", "zh-Hans-CN")).toBe("en");
    expect(resolveAppLocale("zh-CN", "en-US")).toBe("zh-CN");
  });

  it("follows the system language when the preference is system", () => {
    expect(resolveAppLocale("system", "zh-Hans-CN")).toBe("zh-CN");
    expect(resolveAppLocale("system", "zh-TW")).toBe("zh-CN");
    expect(resolveAppLocale("system", "fr-FR")).toBe("en");
    expect(resolveAppLocale("system", undefined)).toBe("en");
  });
});

describe("createTranslator", () => {
  it("returns Chinese copy for zh-CN and English for en", () => {
    expect(createTranslator("zh-CN")("Settings")).toBe("设置");
    expect(createTranslator("en")("Settings")).toBe("Settings");
  });

  it("falls back to the English source for strings without a translation", () => {
    expect(createTranslator("zh-CN")("Not translated yet")).toBe(
      "Not translated yet",
    );
  });

  it("fills named values", () => {
    expect(
      createTranslator("zh-CN")("About {appName}", { appName: "Pond" }),
    ).toBe("关于 Pond");
    expect(createTranslator("en")("About {appName}", { appName: "Pond" })).toBe(
      "About Pond",
    );
  });
});
