import type { PlaygroundImproveInput } from "../../../shared/playground-contracts";
import { PLAYGROUND_PROMPT_MAX } from "../../../shared/playground-contracts";

/**
 * Rules every image model shares, taken from the three model cards: visible
 * detail over mood words, quoted text, and edits that name what stays.
 */
const SHARED_RULES = `You rewrite prompts for an image model so it gets what the person means on the first try.

Keep:
- Every subject, detail, name and number the person wrote. Never drop, contradict or water down any of it.
- The language of the person's prompt. Write in that language, even when these rules are in English.
- Words meant to appear in the image, exactly as written, in quotes.

Add what the image model needs and the person left out:
- What the image is for and its main subject, first.
- Composition for the given aspect ratio: framing, where the subject sits, what fills the rest.
- Setting, lighting (direction, softness, color temperature), materials and textures, a color palette, and the medium or style.
- For photographs, the shot type and lens feel. For people, framing, pose, gaze and what their hands touch.
Replace vague mood words ("beautiful", "high-end", "cinematic vibe") with the visible details that create that mood.
Don't invent brand names, slogans, real people or extra text the person didn't ask for.

Length: about 60 to 180 words, or 100 to 300 Chinese characters. A short idea gets a short, vivid prompt; don't pad it.

Reply with the rewritten prompt only: no preface, no explanation, no markdown fences, no surrounding quotes.`;

const GPT_RULES = `Write for OpenAI GPT Image 2.6, following OpenAI's prompting guide:
- Open with the purpose and subject in one sentence, e.g. "A product photo of…" or "A poster for…".
- For a scene with many parts, use short labeled sections in the prompt's language: scene, subject, details, constraints.
- For a photographic look, say "photorealistic" or "real photograph", then give framing and texture. Camera terms are look hints.
- Text in the image: quote it, give its position and font style, and say to render it exactly once. Spell rare words or brand names letter by letter.
- Gather exclusions in one closing line, e.g. "No extra text, no watermark, no unrelated logos."`;

const NANO_RULES = `Write for Google Nano Banana 3, following Google's prompting guidance:
- Describe the scene in flowing sentences, not a list of keywords.
- Say what is there instead of what isn't: "an empty street", not "no cars". Avoid negative words.
- For a layered scene, go in order: background, middle ground, foreground subject, then the camera viewpoint.
- Give exact colors as hex codes when the person names brand or exact colors, and name fonts for any text.
- Text in the image: quote it and give its position and font.`;

const SEEDREAM_RULES = `Write for ByteDance Seedream 5.5:
- Never use negation or exclusion words such as "no", "without", "不要", "没有" or "去掉": naming a thing pulls it into the image. Write the clean result instead, e.g. "a plain ceramic cup", "a solid pale background".
- No "if… then…" sentences. Describe the finished picture, not a process.
- Order: subject and action, setting, style, lighting, composition.
- It renders Chinese and dense small text well: quote exact text and give its position.`;

function modelRules(provider: PlaygroundImproveInput["provider"]): string {
  switch (provider) {
    case "openai":
      return GPT_RULES;
    case "gemini":
      return NANO_RULES;
    case "dreamina":
      return SEEDREAM_RULES;
  }
}

function editRules(provider: PlaygroundImproveInput["provider"]): string {
  if (provider === "dreamina") {
    return `A reference image is attached, so this is an edit. First say what stays as it is (composition, the subject's look, lighting, color tone), then "只修改：" or "Only change:" with one sentence per change. Point at things by where they are in the frame, e.g. "the cup on the left side of the table". Don't list the attribute being changed among the things that stay.`;
  }
  if (provider === "openai") {
    return `A reference image is attached, so this is an edit. Say "Change only…" for what the person wants changed, then list what must stay the same: identity, shape, layout, lighting, saturation, contrast, camera angle and the objects around it.`;
  }
  return `A reference image is attached, so this is an edit. Name the object to change and its new material, color or text, describe how it blends with the surrounding light, and say the rest of the image stays untouched.`;
}

function transparentRule(provider: PlaygroundImproveInput["provider"]): string {
  if (provider === "dreamina") {
    return `The image has a transparent background. Describe a standalone asset with clean edges on a transparent background, and nothing behind it.`;
  }
  if (provider === "openai") {
    return `The image has a transparent background. Say the subject is isolated on a fully transparent background with a crisp silhouette and no halo. Close with: no backdrop, no checkerboard, no scenery, no shadow.`;
  }
  return `The image has a transparent background. Say the subject is "isolated on a transparent background"; for glass, smoke or haze say it is semi-transparent in the alpha channel. Never mention a checkerboard or a backdrop color.`;
}

export function improveInstructions(input: PlaygroundImproveInput): string {
  return [
    SHARED_RULES,
    modelRules(input.provider),
    input.hasReference ? editRules(input.provider) : null,
    input.transparent ? transparentRule(input.provider) : null,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function improveRequest(input: PlaygroundImproveInput): string {
  return [
    `Image model: ${input.modelLabel}`,
    `Aspect ratio: ${input.ratio}`,
    `Prompt to rewrite:\n${input.prompt.trim()}`,
  ].join("\n");
}

/** Drops fences, a "Prompt:" label or wrapping quotes a model adds despite being asked not to. */
export function cleanImproved(text: string): string {
  let result = text.trim();
  const fenced = /^```[\w-]*\n([\s\S]*?)\n```$/.exec(result);
  if (fenced?.[1]) result = fenced[1].trim();
  result = result.replace(/^(?:improved prompt|prompt|提示词)\s*[:：]\s*/i, "");
  const quoted = /^["“「](.*)["”」]$/s.exec(result);
  if (quoted?.[1] && !/["“”「」]/.test(quoted[1])) result = quoted[1].trim();
  return result.slice(0, PLAYGROUND_PROMPT_MAX);
}
