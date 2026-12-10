import { describe, expect, it } from "vitest";
import { cleanImproved, improveInstructions } from "./prompt-rules";

const base = {
  modelLabel: "Seedream 5.5",
  prompt: "一只猫",
  ratio: "1:1" as const,
  hasReference: false,
  transparent: false,
};

describe("improveInstructions", () => {
  it("tells Seedream to avoid negation and GPT to gather exclusions", () => {
    const seedream = improveInstructions({ ...base, provider: "dreamina" });
    const gpt = improveInstructions({ ...base, provider: "openai" });
    expect(seedream).toContain("Never use negation");
    expect(seedream).not.toContain("closing line");
    expect(gpt).toContain("closing line");
  });

  it("adds edit and transparency rules only when they apply", () => {
    const plain = improveInstructions({ ...base, provider: "gemini" });
    const edit = improveInstructions({
      ...base,
      provider: "gemini",
      hasReference: true,
      transparent: true,
    });
    expect(plain).not.toContain("this is an edit");
    expect(edit).toContain("this is an edit");
    expect(edit).toContain("isolated on a transparent background");
  });
});

describe("cleanImproved", () => {
  it("drops fences, labels and wrapping quotes", () => {
    expect(cleanImproved("```\nA red fox\n```")).toBe("A red fox");
    expect(cleanImproved("提示词：一只橘猫")).toBe("一只橘猫");
    expect(cleanImproved("“一只橘猫在窗边”")).toBe("一只橘猫在窗边");
  });

  it("keeps quotes that belong to text in the image", () => {
    const prompt = '"Hello" written on a sign, and "World" below it';
    expect(cleanImproved(prompt)).toBe(prompt);
  });
});
