import { z } from "zod";

/** Playground makes images with the user's own OpenAI or Gemini key, or their Dreamina (即梦) CLI login. */
export const PLAYGROUND_PROVIDERS = ["openai", "gemini", "dreamina"] as const;
export type PlaygroundProvider = (typeof PLAYGROUND_PROVIDERS)[number];

export const PLAYGROUND_RATIOS = [
  "1:1",
  "3:4",
  "4:3",
  "2:3",
  "3:2",
  "9:16",
  "16:9",
  "21:9",
] as const;
export type PlaygroundRatio = (typeof PLAYGROUND_RATIOS)[number];

/** GPT Image's `quality`; `auto` lets the model pick. */
export const PLAYGROUND_QUALITIES = ["auto", "low", "medium", "high"] as const;
export type PlaygroundQuality = (typeof PLAYGROUND_QUALITIES)[number];

/** Nano Banana 3's `thinking_level`; `auto` leaves it to the model. */
export const PLAYGROUND_THINKING = [
  "auto",
  "minimal",
  "medium",
  "high",
] as const;
export type PlaygroundThinking = (typeof PLAYGROUND_THINKING)[number];

export interface PlaygroundResolution {
  /** Sent as is: `2K` to Gemini and Dreamina; a long-edge tier that becomes pixels for GPT Image. */
  value: string;
  /** Price or limit worth knowing before picking it; English source text for `t()`. */
  note: string;
  /** Dreamina only offers it to members. */
  vip?: boolean;
}

export interface PlaygroundModel {
  id: string;
  label: string;
  /** Fits beside the logo on an image. */
  short: string;
  /** What sets it apart, shown under its name when picking a model. */
  note: string;
  ratios: ReadonlyArray<PlaygroundRatio>;
  resolutions: ReadonlyArray<PlaygroundResolution>;
  /** The resolution used until the user picks another. */
  resolution: string;
  /** Empty when the model has no quality setting. */
  qualities: ReadonlyArray<PlaygroundQuality>;
  /** Empty when the model has no thinking setting. */
  thinking: ReadonlyArray<PlaygroundThinking>;
  /** Most images one run can return. */
  maxCount: number;
}

/** All four models accept every ratio the Playground offers. */
const ALL_RATIOS = PLAYGROUND_RATIOS;

/** GPT Image sizes by long edge. 4K is capped by the API at 3840 px and about 8.3 million pixels. */
const GPT_RESOLUTIONS = [
  { value: "1K", note: "1024 px long edge" },
  { value: "1.5K", note: "1536 px long edge" },
  { value: "2K", note: "2048 px long edge" },
  { value: "4K", note: "Up to 3840 px, slower" },
] as const satisfies ReadonlyArray<PlaygroundResolution>;

export const PLAYGROUND_MODELS = {
  openai: [
    {
      id: "gpt-image-2.6-flare",
      label: "GPT Image 2.6 Flare",
      short: "Flare",
      note: "Fast and cheap, up to 4K",
      ratios: ALL_RATIOS,
      resolutions: GPT_RESOLUTIONS,
      resolution: "1.5K",
      qualities: PLAYGROUND_QUALITIES,
      thinking: [],
      maxCount: 10,
    },
    {
      id: "gpt-image-2.6-sunburst",
      label: "GPT Image 2.6 Sunburst",
      short: "Sunburst",
      note: "Finest detail, up to 4K",
      ratios: ALL_RATIOS,
      resolutions: GPT_RESOLUTIONS,
      resolution: "2K",
      qualities: PLAYGROUND_QUALITIES,
      thinking: [],
      maxCount: 10,
    },
  ],
  gemini: [
    {
      id: "gemini-nano-banana-3",
      label: "Nano Banana 3",
      short: "Nano Banana 3",
      note: "Up to 8K, with cutouts, layers and repainting",
      ratios: ALL_RATIOS,
      resolutions: [
        { value: "1K", note: "About $0.03 each" },
        { value: "2K", note: "About $0.05 each" },
        { value: "4K", note: "About $0.11 each" },
        { value: "8K", note: "About $0.34 each, takes minutes" },
      ],
      resolution: "2K",
      qualities: [],
      thinking: PLAYGROUND_THINKING,
      maxCount: 1,
    },
  ],
  dreamina: [
    {
      id: "seedream_5.5",
      label: "Seedream 5.5",
      short: "Seedream 5.5",
      note: "Up to 3K, paid with Dreamina credits",
      ratios: ALL_RATIOS,
      resolutions: [
        { value: "1.5K", note: "For every account" },
        { value: "2K", note: "Dreamina members", vip: true },
        { value: "3K", note: "Dreamina members", vip: true },
      ],
      resolution: "2K",
      qualities: [],
      thinking: [],
      maxCount: 8,
    },
  ],
} as const satisfies Record<PlaygroundProvider, ReadonlyArray<PlaygroundModel>>;

export const PLAYGROUND_PROVIDER_LABELS = {
  openai: "OpenAI",
  gemini: "Gemini",
  dreamina: "Dreamina",
} as const satisfies Record<PlaygroundProvider, string>;

export function playgroundModel(
  provider: PlaygroundProvider,
  id: string,
): PlaygroundModel | null {
  const models: ReadonlyArray<PlaygroundModel> = PLAYGROUND_MODELS[provider];
  return models.find((model) => model.id === id) ?? null;
}

/** What stands between the user and a provider: nothing, a key, the CLI, or its sign-in. */
export type PlaygroundProviderState =
  | "ready"
  | "missing_key"
  | "not_installed"
  | "signed_out";

export interface PlaygroundProviderStatus {
  provider: PlaygroundProvider;
  state: PlaygroundProviderState;
  /** Dreamina's remaining credits, when signed in. */
  credit: number | null;
  /** Dreamina membership, which unlocks 2K and 3K. */
  vip: boolean;
}

export type PlaygroundFailure =
  | "missing_key"
  | "invalid_key"
  | "not_installed"
  | "signed_out"
  | "no_credit"
  | "blocked"
  | "first_use_on_web"
  | "rate_limited"
  | "reference_unreadable"
  | "timeout"
  | "failed";

export const PLAYGROUND_PROMPT_MAX = 4000;

/** How one run renders, past the prompt and ratio. */
export interface PlaygroundParams {
  resolution: string;
  quality: PlaygroundQuality;
  thinking: PlaygroundThinking;
  count: number;
  transparent: boolean;
}

/** What the user picked, where null means the model's default. */
export interface PlaygroundParamPicks {
  resolution: string | null;
  quality: PlaygroundQuality;
  thinking: PlaygroundThinking;
  count: number;
  transparent: boolean;
}

/** Fits the picks to one model: unknown or locked resolutions fall back, and settings it lacks reset. */
export function paramsFor(
  model: PlaygroundModel,
  picks: PlaygroundParamPicks,
  vip: boolean,
): PlaygroundParams {
  const open = model.resolutions.filter((option) => vip || !option.vip);
  const fallback = open.some((option) => option.value === model.resolution)
    ? model.resolution
    : (open[0]?.value ?? model.resolution);
  return {
    resolution: open.some((option) => option.value === picks.resolution)
      ? (picks.resolution ?? fallback)
      : fallback,
    quality: model.qualities.includes(picks.quality) ? picks.quality : "auto",
    thinking: model.thinking.includes(picks.thinking) ? picks.thinking : "auto",
    count: Math.min(Math.max(1, picks.count), model.maxCount),
    transparent: picks.transparent,
  };
}

/** The model that cuts out subjects, splits layers, and repaints a brushed area. */
export const NANO_BANANA = {
  provider: "gemini",
  model: "gemini-nano-banana-3",
} as const;

/**
 * `generate` makes a new image (from the reference, when there is one).
 * The rest work on a source image with Nano Banana 3: `cutout` lifts one subject onto transparency,
 * `layers` splits it into full-canvas layers, and `inpaint` repaints only the masked area.
 */
export const PLAYGROUND_TASKS = [
  "generate",
  "cutout",
  "layers",
  "inpaint",
] as const;
export type PlaygroundTask = (typeof PLAYGROUND_TASKS)[number];

/** A painted mask arrives as a PNG data URL; 2K at 8 bits stays well under this. */
const MASK_MAX = 24 * 1024 * 1024;

export const PlaygroundGenerateSchema = z
  .object({
    provider: z.enum(PLAYGROUND_PROVIDERS),
    model: z.string().min(1),
    /** Empty only for `cutout` and `layers`, which then pick the subject and elements themselves. */
    prompt: z.string().trim().max(PLAYGROUND_PROMPT_MAX),
    ratio: z.enum(PLAYGROUND_RATIOS),
    referenceSaveId: z.string().min(1).nullable(),
    task: z.enum(PLAYGROUND_TASKS).optional(),
    /** A PNG with a real alpha channel instead of a backdrop. */
    transparent: z.boolean().optional(),
    /** One of the model's resolutions; the model's default when left out. */
    resolution: z.string().max(8).optional(),
    quality: z.enum(PLAYGROUND_QUALITIES).optional(),
    thinking: z.enum(PLAYGROUND_THINKING).optional(),
    count: z.number().int().min(1).max(10).optional(),
    /** A Playground image not yet in the Library, used as the source instead of a Save. */
    sourceImageId: z
      .string()
      .regex(/^[\w-]+$/)
      .nullable()
      .optional(),
    /** White marks the area `inpaint` may change; black stays as it is. */
    mask: z
      .string()
      .startsWith("data:image/png;base64,")
      .max(MASK_MAX)
      .nullable()
      .optional(),
  })
  .refine(
    (input) =>
      input.prompt.length > 0 ||
      input.task === "cutout" ||
      input.task === "layers",
    { message: "Describe the image first.", path: ["prompt"] },
  );
export type PlaygroundGenerateInput = z.infer<typeof PlaygroundGenerateSchema>;

export interface PlaygroundImage {
  /** Names the generated file main holds until it is added to the Library or discarded. */
  id: string;
  dataUrl: string;
  width: number | null;
  height: number | null;
}

export type PlaygroundGenerateResult =
  | { ok: true; images: Array<PlaygroundImage> }
  | { ok: false; reason: PlaygroundFailure; detail: string | null };

export const PlaygroundSaveSchema = z.object({
  imageId: z.string().regex(/^[\w-]+$/),
  prompt: z.string().max(PLAYGROUND_PROMPT_MAX),
  provider: z.enum(PLAYGROUND_PROVIDERS),
  model: z.string().max(100),
});

export type PlaygroundSaveResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export interface PlaygroundReference {
  id: string;
  title: string;
  /** The image file inside the Save, for its `pond://` thumbnail. */
  path: string;
}

export type PlaygroundLoginStart =
  | { ok: true; url: string; code: string; deviceCode: string }
  | { ok: false; reason: "not_installed" | "failed" };

export const PlaygroundImproveSchema = z.object({
  provider: z.enum(PLAYGROUND_PROVIDERS),
  /** Named to the text model, so it knows which image model it writes for. */
  modelLabel: z.string().min(1).max(100),
  prompt: z.string().trim().min(1).max(PLAYGROUND_PROMPT_MAX),
  ratio: z.enum(PLAYGROUND_RATIOS),
  /** A reference image is attached, so the prompt describes an edit. */
  hasReference: z.boolean(),
  transparent: z.boolean(),
});
export type PlaygroundImproveInput = z.infer<typeof PlaygroundImproveSchema>;

export type PlaygroundImproveResult =
  | { ok: true; prompt: string }
  | { ok: false; reason: "no_model" | "failed"; detail: string | null };

/** The Assistant's text model that rewrites prompts, or null when none is set up. */
export type PlaygroundPromptHelper = { name: string } | null;

export type PlaygroundLocalPick =
  | { ok: true; image: PlaygroundImage; title: string }
  | { ok: false; reason: "canceled" | "unreadable" };

export interface PlaygroundQueryInputs {
  "playground.status": Record<string, never>;
  "playground.generate": PlaygroundGenerateInput;
  "playground.save": z.infer<typeof PlaygroundSaveSchema>;
  "playground.discard": { imageIds: Array<string> };
  "playground.references": { text: string };
  "playground.dreaminaLogin": Record<string, never>;
  "playground.dreaminaCheckLogin": { deviceCode: string };
  "playground.promptHelper": Record<string, never>;
  "playground.improvePrompt": PlaygroundImproveInput;
  "playground.pickLocalImage": Record<string, never>;
}

export interface PlaygroundQueryResults {
  "playground.status": Array<PlaygroundProviderStatus>;
  "playground.generate": PlaygroundGenerateResult;
  "playground.save": PlaygroundSaveResult;
  "playground.discard": { ok: true };
  "playground.references": Array<PlaygroundReference>;
  "playground.dreaminaLogin": PlaygroundLoginStart;
  "playground.dreaminaCheckLogin": { ok: boolean };
  "playground.promptHelper": PlaygroundPromptHelper;
  "playground.improvePrompt": PlaygroundImproveResult;
  "playground.pickLocalImage": PlaygroundLocalPick;
}

/** Most named layers one split asks for, after the background. */
const LAYER_NAMES_MAX = 5;

/** The layer names typed for a split, in order. Commas, semicolons and new lines separate them. */
export function layerNames(hint: string): Array<string> {
  return hint
    .split(/[,，、;；\n]/)
    .map((name) => name.trim())
    .filter(Boolean)
    .slice(0, LAYER_NAMES_MAX);
}
