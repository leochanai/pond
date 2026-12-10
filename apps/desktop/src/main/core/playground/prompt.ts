import type { LanguageModel } from "ai";
import log from "electron-log/main.js";
import { ASSISTANT_MODELS } from "../../../shared/assistant";
import type {
  PlaygroundImproveInput,
  PlaygroundImproveResult,
  PlaygroundPromptHelper,
} from "../../../shared/playground-contracts";
import { displayName } from "../../../shared/provider-models";
import { loadModel } from "../agent/adapter";
import { keyFor, parseProvider } from "../agent/keys";
import { connectionFor } from "../agent/provider-models";
import { getPrefs } from "../prefs";
import {
  cleanImproved,
  improveInstructions,
  improveRequest,
} from "./prompt-rules";

/** Thinking models spend part of this before they answer. */
const REPLY_TOKENS = 4000;
const CALL_TIMEOUT_MS = 90_000;

interface Helper {
  name: string;
  load: () => Promise<LanguageModel | null>;
}

/** The text model chosen for the Assistant, under the same key checks as its chat. */
async function assistantHelper(): Promise<Helper | null> {
  const prefs = await getPrefs();
  const model = ASSISTANT_MODELS.find(
    (entry) => entry.id === prefs.agent.languageModel,
  );
  const provider = model ? parseProvider(model.id) : null;
  if (!model || !provider) return null;
  const apiKey = await keyFor(provider);
  const enabled = prefs.agent.enabledKeys[model.id];
  if (model.needsKey ? !apiKey || enabled === false : enabled !== true) {
    return null;
  }
  const connection = connectionFor(provider, prefs.agent, model.model);
  return {
    name:
      connection.modelId === model.model
        ? model.name
        : displayName(connection.modelId),
    load: () =>
      loadModel({
        provider,
        model: connection.modelId,
        apiKey,
        baseUrl: connection.baseUrl,
      }),
  };
}

export async function promptHelper(): Promise<PlaygroundPromptHelper> {
  const helper = await assistantHelper().catch(() => null);
  return helper ? { name: helper.name } : null;
}

export async function improvePrompt(
  input: PlaygroundImproveInput,
): Promise<PlaygroundImproveResult> {
  const helper = await assistantHelper().catch(() => null);
  const languageModel = helper ? await helper.load().catch(() => null) : null;
  if (!languageModel) return { ok: false, reason: "no_model", detail: null };
  try {
    const { generateText } = await import("ai");
    const result = await generateText({
      model: languageModel,
      instructions: improveInstructions(input),
      prompt: improveRequest(input),
      maxOutputTokens: REPLY_TOKENS,
      abortSignal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    });
    const prompt = cleanImproved(result.text);
    if (!prompt) return { ok: false, reason: "failed", detail: null };
    return { ok: true, prompt };
  } catch (error) {
    log.warn("[pond playground] improve prompt failed", error);
    return {
      ok: false,
      reason: "failed",
      detail: error instanceof Error ? error.message : null,
    };
  }
}
