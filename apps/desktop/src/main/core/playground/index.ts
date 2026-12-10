import type {
  PlaygroundGenerateInput,
  PlaygroundGenerateResult,
  PlaygroundProvider,
  PlaygroundProviderStatus,
} from "../../../shared/playground-contracts";
import {
  NANO_BANANA,
  playgroundModel,
} from "../../../shared/playground-contracts";
import { keyFor } from "../agent/keys";
import {
  dreaminaAccount,
  findDreamina,
  generateWithDreamina,
} from "./dreamina";
import { PlaygroundError } from "./errors";
import { generateWithGemini } from "./gemini";
import { generateWithOpenAI } from "./openai";
import type { Reference } from "./openai";
import { keepImage } from "./store";

/** A whole generation, queue time included, may take this long before the Playground gives up. */
const GENERATE_TIMEOUT_MS = 11 * 60 * 1000;

async function keyStatus(
  provider: "openai" | "gemini",
): Promise<PlaygroundProviderStatus> {
  const key = await keyFor(provider);
  return {
    provider,
    state: key ? "ready" : "missing_key",
    credit: null,
    vip: false,
  };
}

async function dreaminaStatus(): Promise<PlaygroundProviderStatus> {
  if (!(await findDreamina())) {
    return {
      provider: "dreamina",
      state: "not_installed",
      credit: null,
      vip: false,
    };
  }
  const account = await dreaminaAccount().catch(() => null);
  return {
    provider: "dreamina",
    state: account ? "ready" : "signed_out",
    credit: account?.credit ?? null,
    vip: account?.vip ?? false,
  };
}

export async function playgroundStatus(): Promise<
  Array<PlaygroundProviderStatus>
> {
  return Promise.all([
    keyStatus("openai"),
    keyStatus("gemini"),
    dreaminaStatus(),
  ]);
}

async function requireKey(provider: PlaygroundProvider): Promise<string> {
  if (provider === "dreamina") return "";
  const key = await keyFor(provider);
  if (!key) throw new PlaygroundError("missing_key");
  return key;
}

export async function generate(
  input: PlaygroundGenerateInput,
  reference: Reference | null,
): Promise<PlaygroundGenerateResult> {
  const model = playgroundModel(input.provider, input.model);
  if (!model || !model.ratios.includes(input.ratio)) {
    return {
      ok: false,
      reason: "failed",
      detail: "Unsupported model or ratio.",
    };
  }
  const task = input.task ?? "generate";
  const nano =
    input.provider === NANO_BANANA.provider && model.id === NANO_BANANA.model;
  if (task !== "generate" && !nano) {
    return {
      ok: false,
      reason: "failed",
      detail: "Only Nano Banana 3 can do this.",
    };
  }
  const resolution = input.resolution ?? model.resolution;
  const quality = input.quality ?? "auto";
  const thinking = input.thinking ?? "auto";
  const count = input.count ?? 1;
  if (
    !model.resolutions.some((option) => option.value === resolution) ||
    (quality !== "auto" && !model.qualities.includes(quality)) ||
    (thinking !== "auto" && !model.thinking.includes(thinking)) ||
    count > model.maxCount
  ) {
    return {
      ok: false,
      reason: "failed",
      detail: "This model doesn't take these settings.",
    };
  }
  const signal = AbortSignal.timeout(GENERATE_TIMEOUT_MS);
  try {
    const key = await requireKey(input.provider);
    const request = {
      key,
      model: model.id,
      prompt: input.prompt,
      ratio: input.ratio,
      reference,
      signal,
      resolution,
      transparent: input.transparent ?? false,
      count,
    };
    const generated =
      input.provider === "openai"
        ? await generateWithOpenAI({ ...request, quality })
        : input.provider === "gemini"
          ? await generateWithGemini({
              ...request,
              task,
              thinking,
              mask: input.mask
                ? Buffer.from(
                    input.mask.slice(input.mask.indexOf(",") + 1),
                    "base64",
                  )
                : null,
            })
          : await generateWithDreamina(request);
    return { ok: true, images: await Promise.all(generated.map(keepImage)) };
  } catch (error) {
    if (error instanceof PlaygroundError) {
      return { ok: false, reason: error.reason, detail: error.detail };
    }
    if (signal.aborted) return { ok: false, reason: "timeout", detail: null };
    return {
      ok: false,
      reason: "failed",
      detail: error instanceof Error ? error.message.slice(0, 500) : null,
    };
  }
}
