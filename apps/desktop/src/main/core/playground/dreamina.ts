import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import which from "which";
import { z } from "zod";
import type {
  PlaygroundLoginStart,
  PlaygroundRatio,
} from "../../../shared/playground-contracts";
import { pathEnvKey, withCliDirectories } from "../agent/cli-runtime";
import { PlaygroundError } from "./errors";
import type { Reference } from "./openai";
import { playgroundDirectory, readImageFile } from "./store";
import type { GeneratedImage } from "./store";

/** Seedream 5.5 runs only through the Dreamina canvas CLI. */
const COMMAND = "dreamina-canvas";
/** Generated nodes go to one canvas of Pond's own, so the user's current canvas stays untouched. */
const CANVAS_NAME = "Pond 乐园";
const RUN_TIMEOUT = "10m";
const TITLE_LENGTH = 40;

const ExitCodeSchema = z.object({ code: z.number() });

interface CliOutput {
  stdout: string;
  stderr: string;
  code: number;
}

async function environment() {
  const env = { ...process.env };
  const key = pathEnvKey(env);
  env[key] = await withCliDirectories(env[key] ?? "");
  return env;
}

/** The Dreamina canvas CLI on this computer, or null when it is not installed. */
export async function findDreamina(): Promise<string | null> {
  const env = await environment();
  return which(COMMAND, { path: env[pathEnvKey(env)] }).catch(() => null);
}

async function run(
  args: Array<string>,
  { timeoutMs = 60_000, signal }: { timeoutMs?: number; signal?: AbortSignal },
): Promise<CliOutput> {
  const executable = await findDreamina();
  if (!executable) throw new PlaygroundError("not_installed");
  const env = await environment();
  return new Promise((resolve) => {
    execFile(
      executable,
      [...args, "--format", "json"],
      {
        env,
        timeout: timeoutMs,
        maxBuffer: 8 * 1024 * 1024,
        signal,
        windowsHide: true,
      },
      (error, stdout, stderr) => {
        const code = error
          ? (ExitCodeSchema.safeParse(error).data?.code ?? 1)
          : 0;
        resolve({ stdout, stderr, code });
      },
    );
  });
}

const EnvelopeSchema = z.object({ ok: z.literal(true), data: z.unknown() });

/** Each command answers with one JSON envelope: `{ ok, data }` or `{ ok: false, error }`. */
function envelope<Schema extends z.ZodType>(
  output: CliOutput,
  schema: Schema,
): z.infer<Schema> {
  const start = output.stdout.indexOf("{");
  if (start !== -1) {
    try {
      const wrapped = EnvelopeSchema.safeParse(
        JSON.parse(output.stdout.slice(start)),
      );
      const data = wrapped.success ? schema.safeParse(wrapped.data.data) : null;
      if (data?.success) return data.data;
    } catch {
      /** Not JSON: the failure below carries the raw output. */
    }
  }
  throw failureFrom(`${output.stdout}\n${output.stderr}`);
}

function failureFrom(text: string): PlaygroundError {
  const lower = text.toLowerCase();
  const detail = text.trim().slice(0, 500) || null;
  if (text.includes("AigcComplianceConfirmationRequired")) {
    return new PlaygroundError("first_use_on_web", detail);
  }
  if (
    lower.includes("not logged in") ||
    lower.includes("unauthorized") ||
    lower.includes("auth login") ||
    text.includes("未登录") ||
    text.includes("登录态")
  ) {
    return new PlaygroundError("signed_out", detail);
  }
  if (
    lower.includes("insufficient") ||
    text.includes("积分不足") ||
    text.includes("余额不足")
  ) {
    return new PlaygroundError("no_credit", detail);
  }
  if (
    lower.includes("compliance") ||
    lower.includes("sensitive") ||
    text.includes("审核") ||
    text.includes("违规")
  ) {
    return new PlaygroundError("blocked", detail);
  }
  return new PlaygroundError("failed", detail);
}

const StatusSchema = z.object({ loggedIn: z.boolean() });
const AccountSchema = z.object({
  availableCredits: z.coerce.number().optional(),
  isVip: z.boolean().optional(),
});

interface DreaminaAccount {
  credit: number | null;
  vip: boolean;
}

/** The signed-in account, or null when the CLI has no valid sign-in. */
export async function dreaminaAccount(): Promise<DreaminaAccount | null> {
  try {
    const status = envelope(
      await run(["auth", "status"], { timeoutMs: 20_000 }),
      StatusSchema,
    );
    if (!status.loggedIn) return null;
    const account = envelope(
      await run(["auth", "account"], { timeoutMs: 20_000 }),
      AccountSchema,
    );
    return {
      credit: account.availableCredits ?? null,
      vip: account.isVip ?? false,
    };
  } catch (error) {
    if (error instanceof PlaygroundError && error.reason === "not_installed") {
      throw error;
    }
    return null;
  }
}

const ChallengeSchema = z.object({
  challenge: z
    .object({
      deviceCode: z.string(),
      userCode: z.string(),
      verificationUri: z.string(),
      verificationUriComplete: z.string().optional(),
    })
    .optional(),
});

export async function startDreaminaLogin(): Promise<PlaygroundLoginStart> {
  try {
    const output = await run(
      ["auth", "login", "--no-browser", "--non-interactive"],
      { timeoutMs: 30_000 },
    );
    const challenge = envelope(output, ChallengeSchema).challenge;
    if (!challenge) return { ok: false, reason: "failed" };
    return {
      ok: true,
      url: challenge.verificationUriComplete ?? challenge.verificationUri,
      code: challenge.userCode,
      deviceCode: challenge.deviceCode,
    };
  } catch (error) {
    if (error instanceof PlaygroundError && error.reason === "not_installed") {
      return { ok: false, reason: "not_installed" };
    }
    return { ok: false, reason: "failed" };
  }
}

/** True once the sign-in the user confirmed in the browser has landed in the CLI. */
export async function checkDreaminaLogin(deviceCode: string): Promise<boolean> {
  await run(["auth", "wait", `--device-code=${deviceCode}`, "--timeout=2s"], {
    timeoutMs: 20_000,
  });
  return (await dreaminaAccount()) !== null;
}

const CanvasListSchema = z.object({
  items: z.array(z.object({ projectId: z.string(), name: z.string() })),
});
const CanvasCreateSchema = z.object({
  project: z.object({ projectId: z.string() }),
});

let canvasId: string | null = null;

async function playgroundCanvas(signal: AbortSignal): Promise<string> {
  if (canvasId) return canvasId;
  const listed = envelope(
    await run(["canvas", "ls"], { signal }),
    CanvasListSchema,
  );
  const found = listed.items.find((item) => item.name === CANVAS_NAME);
  canvasId =
    found?.projectId ??
    envelope(
      await run(["canvas", "create", CANVAS_NAME, "--non-interactive"], {
        signal,
      }),
      CanvasCreateSchema,
    ).project.projectId;
  return canvasId;
}

const UploadSchema = z.object({ resourceId: z.string() });
const NodeSchema = z.object({ node: z.object({ nodeId: z.string() }) });
const QuoteSchema = z.object({
  totalMaxCredits: z.number(),
  confirmationRequired: z.boolean().optional(),
});
const ConfirmSchema = z.object({ creditConfirmationToken: z.string() });
const RunSchema = z.object({
  items: z.array(
    z.looseObject({
      generationState: z.string().optional(),
      resources: z
        .array(z.object({ resourceId: z.string(), state: z.string() }))
        .optional(),
    }),
  ),
});
const DownloadSchema = z.object({ path: z.string() });

function titleFor(prompt: string): string {
  const line = prompt.trim().split("\n")[0] ?? "";
  return line.slice(0, TITLE_LENGTH) || "Pond";
}

/** Literal `{{` in a prompt would read as a reference, so the CLI wants it escaped. */
function escapePrompt(prompt: string): string {
  return prompt.replaceAll("{{", String.raw`\{{`);
}

/**
 * Saves an image node on Pond's canvas, approves exactly its quoted credits, runs it, and downloads the results.
 * Clicking Generate is the approval, as the user chose for Seedream.
 */
export async function generateWithDreamina(input: {
  model: string;
  prompt: string;
  ratio: PlaygroundRatio;
  reference: Reference | null;
  signal: AbortSignal;
  resolution: string;
  transparent: boolean;
  count: number;
}): Promise<Array<GeneratedImage>> {
  const signal = input.signal;
  const account = await dreaminaAccount();
  if (!account) throw new PlaygroundError("signed_out");
  if (input.resolution !== "1.5K" && !account.vip) {
    throw new PlaygroundError(
      "failed",
      "2K and 3K need a Dreamina membership.",
    );
  }
  const project = await playgroundCanvas(signal);
  await mkdir(playgroundDirectory(), { recursive: true });
  const work = await mkdtemp(join(playgroundDirectory(), "dreamina-"));
  try {
    const create = [
      "node",
      "create",
      "image",
      `--project-id=${project}`,
      `--model=${input.model}`,
      `--ratio=${input.ratio}`,
      `--resolution=${input.resolution}`,
      `--count=${input.count}`,
      `--background=${input.transparent ? "transparent" : "auto"}`,
      `--title=${titleFor(input.prompt)}`,
      "--non-interactive",
    ];
    if (input.reference) {
      const extension =
        input.reference.mimeType === "image/jpeg" ? "jpg" : "png";
      const file = join(work, `reference.${extension}`);
      await writeFile(file, input.reference.bytes);
      const { resourceId } = envelope(
        await run(
          [
            "resource",
            "upload",
            `--project-id=${project}`,
            `--file=${file}`,
            "--type=image",
            "--non-interactive",
          ],
          { signal, timeoutMs: 120_000 },
        ),
        UploadSchema,
      );
      create.push(
        "--mode=i2i",
        `--ref=res:${resourceId}`,
        `--prompt={{res:${resourceId}}} ${escapePrompt(input.prompt)}`,
      );
    } else {
      create.push("--mode=t2i", `--prompt=${escapePrompt(input.prompt)}`);
    }
    const { nodeId } = envelope(await run(create, { signal }), NodeSchema).node;
    const target = [`--node-id=${nodeId}`, `--project-id=${project}`];

    const quote = envelope(
      await run(["node", "quote", ...target], { signal }),
      QuoteSchema,
    );
    const runArgs = [
      "node",
      "run",
      ...target,
      "--wait",
      `--timeout=${RUN_TIMEOUT}`,
      "--non-interactive",
    ];
    if (quote.confirmationRequired) {
      const { creditConfirmationToken } = envelope(
        await run(
          [
            "node",
            "confirm",
            ...target,
            `--credit-ceiling=${Math.ceil(quote.totalMaxCredits)}`,
            "--non-interactive",
          ],
          { signal },
        ),
        ConfirmSchema,
      );
      runArgs.push(`--credit-token=${creditConfirmationToken}`);
    }

    const result = envelope(
      await run(runArgs, { signal, timeoutMs: 11 * 60 * 1000 }),
      RunSchema,
    );
    const item = result.items[0];
    if (!item || item.generationState !== "succeeded") {
      throw failureFrom(JSON.stringify(item ?? result));
    }
    const resources = (item.resources ?? []).filter(
      (resource) => resource.state === "succeeded",
    );
    if (!resources.length) {
      throw new PlaygroundError("failed", "No image returned.");
    }
    const files = await Promise.all(
      resources.map(async (resource, index) => {
        const download = envelope(
          await run(
            [
              "resource",
              "download",
              resource.resourceId,
              `--project-id=${project}`,
              `--output=${join(work, `result-${index}.png`)}`,
            ],
            { signal, timeoutMs: 120_000 },
          ),
          DownloadSchema,
        );
        return download.path;
      }),
    );
    return await Promise.all(
      files.map((file) => readImageFile(file, { width: null, height: null })),
    );
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
