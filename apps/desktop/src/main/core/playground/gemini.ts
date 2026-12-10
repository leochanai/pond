import sharp from "sharp";
import { z } from "zod";
import { layerNames } from "../../../shared/playground-contracts";
import type {
  PlaygroundRatio,
  PlaygroundTask,
  PlaygroundThinking,
} from "../../../shared/playground-contracts";
import { httpFailure, PlaygroundError } from "./errors";
import type { Reference } from "./openai";
import type { GeneratedImage } from "./store";

/** Nano Banana 3 answers on the Interactions API, not generateContent. */
const API = "https://generativelanguage.googleapis.com/v1beta/interactions";
const API_REVISION = "2026-05-20";
/** Masked edits render at 2K: their base can't exceed the 2K tile budget anyway. */
const MASK_IMAGE_SIZE = "2K";

/** Every aspect ratio Nano Banana 3 accepts, as width over height. */
const NANO_RATIOS = [
  "1:1",
  "1:4",
  "1:8",
  "2:3",
  "3:2",
  "3:4",
  "4:1",
  "4:3",
  "4:5",
  "5:4",
  "8:1",
  "9:16",
  "16:9",
  "21:9",
] as const;

/** A masked edit's base must fit 2048 tiles of 32 px and keep a 512 px short side. */
const MASK_TILE = 32;
const MASK_TILE_BUDGET = 2048;
const MASK_MIN_SIDE = 512;

const ImageItemSchema = z.object({
  type: z.string(),
  data: z.string().optional(),
  mime_type: z.string().optional(),
});

const ResponseSchema = z.object({
  status: z.string().optional(),
  steps: z
    .array(
      z.object({
        type: z.string().optional(),
        content: z.array(ImageItemSchema).optional(),
      }),
    )
    .optional(),
  output_image: z
    .object({ data: z.string().optional(), mime_type: z.string().optional() })
    .optional(),
});

interface PixelSize {
  width: number;
  height: number;
}

interface GeminiRequest {
  key: string;
  model: string;
  prompt: string;
  ratio: PlaygroundRatio;
  reference: Reference | null;
  signal: AbortSignal;
  task: PlaygroundTask;
  transparent: boolean;
  mask: Buffer | null;
  /** `1K` to `8K`; cutouts and layers use it too. */
  resolution: string;
  thinking: PlaygroundThinking;
}

interface ImagePart {
  type: "image";
  mime_type: string;
  data: string;
  annotations?: Array<{ type: "image_metadata"; reference_type: string }>;
}

function imagePart(bytes: Buffer, mimeType: string, role?: string): ImagePart {
  const part: ImagePart = {
    type: "image",
    mime_type: mimeType,
    data: bytes.toString("base64"),
  };
  if (role) {
    part.annotations = [{ type: "image_metadata", reference_type: role }];
  }
  return part;
}

/** The supported ratio closest to the source, so layers and cutouts keep its frame. */
function closestRatio(width: number, height: number): string {
  const target = Math.log(width / height);
  let best: string = NANO_RATIOS[0];
  let distance = Number.POSITIVE_INFINITY;
  for (const ratio of NANO_RATIOS) {
    const [w, h] = ratio.split(":").map(Number);
    if (!w || !h) continue;
    const gap = Math.abs(Math.log(w / h) - target);
    if (gap < distance) {
      best = ratio;
      distance = gap;
    }
  }
  return best;
}

async function sizeOf(bytes: Buffer): Promise<PixelSize> {
  const meta = await sharp(bytes, { failOn: "none" }).metadata();
  if (!meta.width || !meta.height) {
    throw new PlaygroundError("reference_unreadable");
  }
  const turned = (meta.orientation ?? 1) >= 5;
  return turned
    ? { width: meta.height, height: meta.width }
    : { width: meta.width, height: meta.height };
}

/** Largest size, in steps of 32 px, whose tile count fits the masked-edit budget. */
function maskSize(width: number, height: number): PixelSize {
  const tiles = Math.ceil(width / MASK_TILE) * Math.ceil(height / MASK_TILE);
  if (tiles <= MASK_TILE_BUDGET) return { width, height };
  let scale = Math.sqrt(
    (MASK_TILE_BUDGET * MASK_TILE * MASK_TILE) / (width * height),
  );
  for (;;) {
    const w = Math.floor((width * scale) / MASK_TILE) * MASK_TILE;
    const h = Math.floor((height * scale) / MASK_TILE) * MASK_TILE;
    if ((w / MASK_TILE) * (h / MASK_TILE) <= MASK_TILE_BUDGET) {
      return { width: w, height: h };
    }
    scale *= 0.98;
  }
}

/** The base and its mask at one EXIF-corrected size inside the budget; the mask is pure black and white. */
async function maskedInputs(
  reference: Reference,
  mask: Buffer,
): Promise<{ base: Buffer; mask: Buffer }> {
  const source = await sizeOf(reference.bytes);
  const size = maskSize(source.width, source.height);
  if (Math.min(size.width, size.height) < MASK_MIN_SIDE) {
    throw new PlaygroundError(
      "reference_unreadable",
      "The image is too small to repaint part of it.",
    );
  }
  /** The mask edit rejects a base with an alpha channel, so transparent images go on white. */
  const base = await sharp(reference.bytes, { failOn: "none" })
    .rotate()
    .flatten({ background: "#ffffff" })
    .resize(size.width, size.height, { fit: "fill" })
    .png()
    .toBuffer();
  const painted = await sharp(mask, { failOn: "none" })
    .flatten({ background: "#000000" })
    .resize(size.width, size.height, { fit: "fill" })
    .greyscale()
    .threshold(128)
    .png()
    .toBuffer();
  return { base, mask: painted };
}

function cutoutPrompt(subject: string): string {
  return [
    `Segment and extract only ${subject || "the main subject"} from this image.`,
    "Keep it at its exact original position, size and silhouette, with clean edges.",
    "Isolated on a transparent background.",
  ].join(" ");
}

function layersPrompt(hint: string): string {
  const names = layerNames(hint);
  const keep =
    "Keep every element at its EXACT original pixel coordinates and scale. Do not re-center, enlarge or crop anything.";
  if (!names.length) {
    return [
      "Split this image into 3 to 6 separate full-canvas layers.",
      "Layer 1 is the clean background with all foreground subjects and text removed and the hidden areas filled in.",
      "Each following layer is one main foreground element or text block, isolated at its exact original position and size on a transparent background, ordered from back to front.",
      keep,
    ].join(" ");
  }
  return [
    `Split this image into ${names.length + 1} separate full-canvas layers.`,
    `Layer 1: the clean background with ${names.join(", ")} removed and the hidden areas filled in.`,
    ...names.map(
      (name, index) =>
        `Layer ${index + 2}: ${name}, isolated at its exact original position and size on a transparent background.`,
    ),
    keep,
  ].join(" ");
}

function inpaintPrompt(change: string): string {
  return [
    `Inside the masked area: ${change}`,
    "Match the lighting, perspective and grain of the surrounding image so the edit blends in.",
  ].join(" ");
}

async function requestBody(input: GeminiRequest): Promise<object> {
  const { task, reference } = input;
  if (task === "generate") {
    return {
      model: input.model,
      input: [
        {
          type: "text",
          text: input.transparent
            ? `${input.prompt}. Isolated on a transparent background.`
            : input.prompt,
        },
        ...(reference ? [imagePart(reference.bytes, reference.mimeType)] : []),
      ],
      response_format: input.transparent
        ? {
            type: "image",
            image_size: input.resolution,
            aspect_ratio: input.ratio,
            background: "transparent",
            mime_type: "image/png",
          }
        : {
            type: "image",
            image_size: input.resolution,
            aspect_ratio: input.ratio,
          },
      /** Left out entirely when undefined, so the model keeps its own default. */
      generation_config:
        input.thinking === "auto"
          ? undefined
          : { thinking_level: input.thinking },
    };
  }
  if (!reference) throw new PlaygroundError("reference_unreadable");
  if (task === "inpaint") {
    if (!input.mask) {
      throw new PlaygroundError("failed", "Paint the area to change first.");
    }
    const masked = await maskedInputs(reference, input.mask);
    return {
      model: input.model,
      input: [
        imagePart(masked.base, "image/png", "base_image"),
        imagePart(masked.mask, "image/png", "mask"),
        { type: "text", text: inpaintPrompt(input.prompt) },
      ],
      response_modalities: ["text", "image"],
      generation_config: { thinking_level: "medium" },
      response_format: {
        type: "image",
        mime_type: "image/png",
        image_size: MASK_IMAGE_SIZE,
      },
    };
  }
  const size = await sizeOf(reference.bytes);
  const ratio = closestRatio(size.width, size.height);
  if (task === "cutout") {
    return {
      model: input.model,
      input: [
        imagePart(reference.bytes, reference.mimeType),
        { type: "text", text: cutoutPrompt(input.prompt) },
      ],
      response_format: {
        type: "image",
        background: "transparent",
        mime_type: "image/png",
        aspect_ratio: ratio,
        image_size: input.resolution,
      },
    };
  }
  return {
    model: input.model,
    input: [
      imagePart(reference.bytes, reference.mimeType),
      { type: "text", text: layersPrompt(input.prompt) },
    ],
    generation_config: { thinking_level: "high" },
    response_format: {
      type: "image",
      aspect_ratio: ratio,
      mime_type: "image/png",
      image_size: input.resolution,
    },
  };
}

/** Makes or edits images with Nano Banana 3. Layers come back in order, background first. */
export async function generateWithGemini(
  input: GeminiRequest,
): Promise<Array<GeneratedImage>> {
  const response = await fetch(API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": input.key,
      "Api-Revision": API_REVISION,
    },
    body: JSON.stringify(await requestBody(input)),
    signal: input.signal,
  });
  const text = await response.text();
  if (!response.ok) throw httpFailure(response.status, text);
  const parsed = ResponseSchema.safeParse(JSON.parse(text));
  if (!parsed.success) throw new PlaygroundError("failed", text.slice(0, 500));
  const blocks = (parsed.data.steps ?? [])
    .filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .filter((item) => item.type === "image" && item.data);
  const top = parsed.data.output_image;
  const found = blocks.length ? blocks : top?.data ? [top] : [];
  const images = found.flatMap((item) =>
    item.data
      ? [
          {
            bytes: Buffer.from(item.data, "base64"),
            mimeType: item.mime_type || "image/png",
            width: null,
            height: null,
          },
        ]
      : [],
  );
  if (images.length) return images;
  const status = parsed.data.status ?? "";
  if (/safety|block|prohibit/i.test(status)) {
    throw new PlaygroundError("blocked", status);
  }
  throw new PlaygroundError("failed", status || "No image returned.");
}
