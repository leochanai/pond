import { z } from "zod";
import type {
  PlaygroundQuality,
  PlaygroundRatio,
} from "../../../shared/playground-contracts";
import { httpFailure, PlaygroundError } from "./errors";
import type { GeneratedImage } from "./store";

const API = "https://api.openai.com/v1/images";

interface ImageSize {
  width: number;
  height: number;
}

/** The API rejects a long edge past 3840 px and, near 4K, more than this many pixels. */
const MAX_EDGE = 3840;
const MAX_PIXELS = 3840 * 2160;

function longEdge(resolution: string): number {
  switch (resolution) {
    case "1K":
      return 1024;
    case "2K":
      return 2048;
    case "4K":
      return MAX_EDGE;
    default:
      return 1536;
  }
}

/** Rounds down to a multiple of 16, which GPT Image requires of both sides. */
function floorTo16(value: number): number {
  return Math.max(16, Math.floor(value / 16) * 16);
}

/** GPT Image takes any size whose sides are multiples of 16; the tier sets the long edge, inside the pixel budget. */
function sizeFor(resolution: string, ratio: PlaygroundRatio): ImageSize {
  const [w = 1, h = 1] = ratio.split(":").map(Number);
  const long = longEdge(resolution);
  let scale = long / Math.max(w, h);
  if (w * scale * (h * scale) > MAX_PIXELS) {
    scale = Math.sqrt(MAX_PIXELS / (w * h));
  }
  return { width: floorTo16(w * scale), height: floorTo16(h * scale) };
}

const ResponseSchema = z.object({
  data: z.array(z.object({ b64_json: z.string().optional() })),
});

export interface Reference {
  bytes: Buffer;
  mimeType: string;
}

export async function generateWithOpenAI(input: {
  key: string;
  model: string;
  prompt: string;
  ratio: PlaygroundRatio;
  reference: Reference | null;
  signal: AbortSignal;
  resolution: string;
  quality: PlaygroundQuality;
  transparent: boolean;
  count: number;
}): Promise<Array<GeneratedImage>> {
  const { width, height } = sizeFor(input.resolution, input.ratio);
  const background = input.transparent ? "transparent" : "auto";
  const size = `${width}x${height}`;
  const headers = { Authorization: `Bearer ${input.key}` };
  let response: Response;
  if (input.reference) {
    const form = new FormData();
    form.set("model", input.model);
    form.set("prompt", input.prompt);
    form.set("size", size);
    form.set("quality", input.quality);
    form.set("background", background);
    form.set("n", String(input.count));
    form.set(
      "image",
      new Blob([new Uint8Array(input.reference.bytes)], {
        type: input.reference.mimeType,
      }),
      "reference.png",
    );
    response = await fetch(`${API}/edits`, {
      method: "POST",
      headers,
      body: form,
      signal: input.signal,
    });
  } else {
    response = await fetch(`${API}/generations`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: input.model,
        prompt: input.prompt,
        size,
        quality: input.quality,
        background,
        n: input.count,
      }),
      signal: input.signal,
    });
  }
  const text = await response.text();
  if (!response.ok) throw httpFailure(response.status, text);
  const parsed = ResponseSchema.safeParse(JSON.parse(text));
  const images = parsed.success
    ? parsed.data.data.flatMap((item) =>
        item.b64_json
          ? [
              {
                bytes: Buffer.from(item.b64_json, "base64"),
                mimeType: "image/png",
                width,
                height,
              },
            ]
          : [],
      )
    : [];
  if (!images.length) throw new PlaygroundError("failed", "No image returned.");
  return images;
}
