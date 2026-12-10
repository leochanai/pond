import { NANO_BANANA } from "@shared/playground-contracts";
import type {
  PlaygroundFailure,
  PlaygroundImage,
  PlaygroundParamPicks,
  PlaygroundParams,
  PlaygroundProvider,
  PlaygroundRatio,
  PlaygroundTask,
} from "@shared/playground-contracts";
import { useSyncExternalStore } from "react";

/** A Save or a picture from the computer picked as the reference image, with the thumbnail the composer shows. */
export interface PlaygroundReferencePick {
  /** The Save; empty for a picture from the computer. */
  id: string;
  title: string;
  thumbUrl: string;
  /** Full-size picture, so an edit can be compared against what it started from. */
  imageUrl: string;
  /** A picture from the computer, copied into the Playground under this image id. */
  imageId?: string;
}

export interface PlaygroundResult extends PlaygroundImage {
  /** The Library Save this image became, once added. */
  savedId: string | null;
  saving: boolean;
}

export interface PlaygroundJob {
  id: string;
  prompt: string;
  provider: PlaygroundProvider;
  model: string;
  ratio: PlaygroundRatio;
  reference: PlaygroundReferencePick | null;
  task: PlaygroundTask;
  /** Asked for a PNG with a real alpha channel. */
  transparent: boolean;
  /** Source image still in the Playground, when the edit started from one not yet in the Library. */
  sourceImageId: string | null;
  /** The painted area for `inpaint`, as a PNG data URL. */
  mask: string | null;
  /** Resolution, quality, thinking and count; null leaves them to the model's defaults. */
  params: Omit<PlaygroundParams, "transparent"> | null;
  startedAt: number;
  /** When the result arrived, so a tile can tell a new image from one made earlier. */
  finishedAt: number | null;
  status: "running" | "done" | "failed";
  images: Array<PlaygroundResult>;
  failure: { reason: PlaygroundFailure; detail: string | null } | null;
}

export interface PlaygroundDraft {
  prompt: string;
  provider: PlaygroundProvider | null;
  model: string | null;
  ratio: PlaygroundRatio;
  reference: PlaygroundReferencePick | null;
  params: PlaygroundParamPicks;
}

interface PlaygroundState {
  draft: PlaygroundDraft;
  jobs: Array<PlaygroundJob>;
}

const LAST_MODEL_KEY = "pond.playground.model";

function lastModel(): { provider: PlaygroundProvider; model: string } | null {
  try {
    const raw = localStorage.getItem(LAST_MODEL_KEY);
    if (!raw) return null;
    const [provider, model] = raw.split("/");
    if (
      (provider === "openai" ||
        provider === "gemini" ||
        provider === "dreamina") &&
      model
    ) {
      return { provider, model };
    }
  } catch {
    /** Storage can be unavailable; the first ready provider is the fallback. */
  }
  return null;
}

function rememberModel(provider: PlaygroundProvider, model: string): void {
  try {
    localStorage.setItem(LAST_MODEL_KEY, `${provider}/${model}`);
  } catch {
    /** Remembering the last model is a convenience, not required. */
  }
}

const remembered = lastModel();

/** Lives outside React so a running job and the draft survive leaving the page. */
let state: PlaygroundState = {
  draft: {
    prompt: "",
    provider: remembered?.provider ?? null,
    model: remembered?.model ?? null,
    ratio: "1:1",
    reference: null,
    params: {
      resolution: null,
      quality: "auto",
      thinking: "auto",
      count: 1,
      transparent: false,
    },
  },
  jobs: [],
};
const listeners = new Set<() => void>();

function set(next: PlaygroundState): void {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePlayground(): PlaygroundState {
  return useSyncExternalStore(subscribe, () => state);
}

function patchJob(id: string, patch: (job: PlaygroundJob) => PlaygroundJob) {
  set({
    ...state,
    jobs: state.jobs.map((job) => (job.id === id ? patch(job) : job)),
  });
}

/** Changes some render settings and keeps the rest. */
export function patchParams(patch: Partial<PlaygroundParamPicks>): void {
  set({
    ...state,
    draft: { ...state.draft, params: { ...state.draft.params, ...patch } },
  });
}

export function patchDraft(patch: Partial<PlaygroundDraft>): void {
  const draft = { ...state.draft, ...patch };
  if (patch.provider && patch.model) rememberModel(patch.provider, patch.model);
  set({ ...state, draft });
}

async function run(job: PlaygroundJob): Promise<void> {
  try {
    const result = await window.pond.query("playground.generate", {
      provider: job.provider,
      model: job.model,
      prompt: job.prompt,
      ratio: job.ratio,
      referenceSaveId: job.sourceImageId ? null : (job.reference?.id ?? null),
      task: job.task,
      transparent: job.transparent,
      sourceImageId: job.sourceImageId,
      mask: job.mask,
      ...job.params,
    });
    patchJob(job.id, (current) =>
      result.ok
        ? {
            ...current,
            status: "done",
            finishedAt: Date.now(),
            images: result.images.map((image) => ({
              ...image,
              savedId: null,
              saving: false,
            })),
          }
        : {
            ...current,
            status: "failed",
            failure: { reason: result.reason, detail: result.detail },
          },
    );
  } catch (error) {
    patchJob(job.id, (current) => ({
      ...current,
      status: "failed",
      failure: {
        reason: "failed",
        detail: error instanceof Error ? error.message : null,
      },
    }));
  }
}

let sequence = 0;

export function startJob(
  input: Pick<
    PlaygroundJob,
    "prompt" | "provider" | "model" | "ratio" | "reference"
  > &
    Partial<
      Pick<
        PlaygroundJob,
        "task" | "transparent" | "sourceImageId" | "mask" | "params"
      >
    >,
): void {
  sequence += 1;
  const job: PlaygroundJob = {
    task: "generate",
    transparent: false,
    sourceImageId: null,
    mask: null,
    params: null,
    ...input,
    id: `${Date.now()}-${sequence}`,
    startedAt: Date.now(),
    finishedAt: null,
    status: "running",
    images: [],
    failure: null,
  };
  set({ ...state, jobs: [job, ...state.jobs] });
  void run(job);
}

export function retryJob(id: string): void {
  const job = state.jobs.find((candidate) => candidate.id === id);
  if (!job) return;
  const next: PlaygroundJob = {
    ...job,
    startedAt: Date.now(),
    status: "running",
    failure: null,
  };
  patchJob(id, () => next);
  void run(next);
}

export function removeJob(id: string): void {
  const job = state.jobs.find((candidate) => candidate.id === id);
  if (!job) return;
  set({
    ...state,
    jobs: state.jobs.filter((candidate) => candidate.id !== id),
  });
  const unsaved = job.images.filter((image) => !image.savedId);
  if (unsaved.length) {
    void window.pond.query("playground.discard", {
      imageIds: unsaved.map((image) => image.id),
    });
  }
}

function patchImage(
  jobId: string,
  imageId: string,
  patch: Partial<PlaygroundResult>,
): void {
  patchJob(jobId, (job) => ({
    ...job,
    images: job.images.map((image) =>
      image.id === imageId ? { ...image, ...patch } : image,
    ),
  }));
}

/** Adds one generated image to the Library; resolves to an error message when it fails. */
export async function saveImage(
  jobId: string,
  imageId: string,
  title?: string,
): Promise<string | null> {
  const job = state.jobs.find((candidate) => candidate.id === jobId);
  if (!job) return null;
  patchImage(jobId, imageId, { saving: true });
  try {
    const result = await window.pond.query("playground.save", {
      imageId,
      prompt: title ?? job.prompt,
      provider: job.provider,
      model: job.model,
    });
    patchImage(jobId, imageId, {
      saving: false,
      savedId: result.ok ? result.id : null,
    });
    return result.ok ? null : result.error;
  } catch (error) {
    patchImage(jobId, imageId, { saving: false });
    return error instanceof Error ? error.message : "";
  }
}

/** Picks a generated image as the next reference, adding it to the Library first since references are Saves. */
export async function pickAsReference(
  jobId: string,
  imageId: string,
): Promise<string | null> {
  const job = state.jobs.find((candidate) => candidate.id === jobId);
  const image = job?.images.find((candidate) => candidate.id === imageId);
  if (!job || !image) return null;
  let savedId = image.savedId;
  if (!savedId) {
    const error = await saveImage(jobId, imageId);
    if (error !== null) return error;
    savedId =
      state.jobs
        .find((candidate) => candidate.id === jobId)
        ?.images.find((candidate) => candidate.id === imageId)?.savedId ?? null;
  }
  if (!savedId) return "";
  patchDraft({
    reference: {
      id: savedId,
      title: job.prompt,
      thumbUrl: image.dataUrl,
      imageUrl: image.dataUrl,
    },
  });
  return null;
}

/** Runs a Nano Banana 3 edit on one generated image; the source stays beside the result for comparing. */
export function startNanoTask(input: {
  jobId: string;
  imageId: string;
  task: "cutout" | "layers" | "inpaint";
  prompt: string;
  mask?: string;
}): void {
  const job = state.jobs.find((candidate) => candidate.id === input.jobId);
  const image = job?.images.find((candidate) => candidate.id === input.imageId);
  if (!job || !image) return;
  startJob({
    prompt: input.prompt,
    provider: NANO_BANANA.provider,
    model: NANO_BANANA.model,
    ratio: job.ratio,
    reference: {
      id: image.savedId ?? "",
      title: job.prompt,
      thumbUrl: image.dataUrl,
      imageUrl: image.dataUrl,
    },
    task: input.task,
    transparent: input.task !== "inpaint",
    sourceImageId: image.savedId ? null : image.id,
    mask: input.mask ?? null,
  });
}
