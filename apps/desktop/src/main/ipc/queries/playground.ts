import { readFile, rm } from "node:fs/promises";
import { basename, extname } from "node:path";
import { saves } from "@pond/schema/db";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import log from "electron-log/main.js";
import { z } from "zod";
import {
  PLAYGROUND_PROVIDER_LABELS,
  PlaygroundGenerateSchema,
  PlaygroundImproveSchema,
  PlaygroundSaveSchema,
  playgroundModel,
} from "../../../shared/playground-contracts";
import type {
  PlaygroundLocalPick,
  PlaygroundReference,
} from "../../../shared/playground-contracts";
import {
  isAuxiliaryKind,
  isOriginalImageKind,
} from "../../../shared/save-file-names";
import { createManualSave } from "../../core/manual-import";
import type { Reference } from "../../core/playground/openai";
import { readLibraryMedia } from "../../core/storage/library-media-storage";
import { getDb } from "../../db";
import { tMain } from "../../lib/i18n";
import { resolvePickedSaveFilePath } from "../helpers";
import { query } from "./params";
import type { QueryHandlerMap } from "./params";

const MAX_REFERENCE_BYTES = 20 * 1024 * 1024;
const IMAGE_MIME = new Map([
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
]);
const TITLE_LENGTH = 80;

function isReferenceImage(file: { kind: string; path: string }): boolean {
  if (isAuxiliaryKind(file.kind)) return false;
  return (
    isOriginalImageKind(file.kind) ||
    IMAGE_MIME.has(extname(file.path).toLowerCase())
  );
}

async function loadReference(saveId: string): Promise<Reference | null> {
  const target = await resolvePickedSaveFilePath(saveId, (files) =>
    Math.max(0, files.findIndex(isReferenceImage)),
  );
  if (!target.ok) return null;
  const mimeType = IMAGE_MIME.get(extname(target.path).toLowerCase());
  if (!mimeType) return null;
  const bytes = await readLibraryMedia(target.path).catch(() => null);
  if (!bytes || bytes.byteLength > MAX_REFERENCE_BYTES) return null;
  return { bytes, mimeType };
}

/** A generated image still waiting in the Playground, used as the source of an edit. */
async function loadPlaygroundImage(id: string): Promise<Reference | null> {
  const { keptImagePath } = await import("../../core/playground/store");
  const path = keptImagePath(id);
  const mimeType = path ? IMAGE_MIME.get(extname(path).toLowerCase()) : null;
  if (!path || !mimeType) return null;
  const bytes = await readFile(path).catch(() => null);
  return bytes ? { bytes, mimeType } : null;
}

async function searchReferences(
  text: string,
): Promise<Array<PlaygroundReference>> {
  const db = await getDb();
  const term = text.trim();
  const pattern = `%${term.replaceAll(/[\\%_]/g, (char) => `\\${char}`)}%`;
  const rows = db
    .select({ id: saves.id, title: saves.title, files: saves.files })
    .from(saves)
    .where(
      and(
        isNull(saves.deletedAt),
        eq(saves.mediaType, "image"),
        term ? sql`${saves.title} LIKE ${pattern} ESCAPE '\\'` : undefined,
      ),
    )
    .orderBy(desc(saves.savedAt))
    .limit(48)
    .all();
  return rows.flatMap((row) => {
    const file = row.files.find(isReferenceImage);
    return file
      ? [{ id: row.id, title: row.title?.trim() || "", path: file.path }]
      : [];
  });
}

/** Asks for one picture on the computer and copies it into the Playground. */
async function pickLocalImage(): Promise<PlaygroundLocalPick> {
  const { BrowserWindow, dialog } = await import("electron");
  const { LOCAL_IMAGE_EXTENSIONS, keepLocalImage } =
    await import("../../core/playground/store");
  const options = {
    title: tMain("Choose a Reference Image"),
    buttonLabel: tMain("Choose"),
    properties: ["openFile" as const],
    filters: [{ name: tMain("Images"), extensions: LOCAL_IMAGE_EXTENSIONS }],
  };
  const window = BrowserWindow.getFocusedWindow();
  const result = await (window
    ? dialog.showOpenDialog(window, options)
    : dialog.showOpenDialog(options));
  const path = result.canceled ? undefined : result.filePaths[0];
  if (!path) return { ok: false, reason: "canceled" };
  const image = await keepLocalImage(path).catch(() => null);
  if (!image) return { ok: false, reason: "unreadable" };
  const name = basename(path);
  const dot = name.lastIndexOf(".");
  return { ok: true, image, title: dot > 0 ? name.slice(0, dot) : name };
}

function titleFor(prompt: string): string {
  const line = prompt.trim().split("\n")[0] ?? "";
  return line.length > TITLE_LENGTH ? `${line.slice(0, TITLE_LENGTH)}…` : line;
}

export const playgroundQueries = {
  "playground.status": query(z.object({}), async () => {
    const { playgroundStatus } = await import("../../core/playground");
    return playgroundStatus();
  }),
  "playground.generate": query(PlaygroundGenerateSchema, async (input) => {
    const { generate } = await import("../../core/playground");
    let reference: Reference | null = null;
    if (input.sourceImageId) {
      reference = await loadPlaygroundImage(input.sourceImageId);
      if (!reference) {
        return {
          ok: false as const,
          reason: "reference_unreadable" as const,
          detail: null,
        };
      }
    } else if (input.referenceSaveId) {
      reference = await loadReference(input.referenceSaveId);
      if (!reference) {
        return {
          ok: false as const,
          reason: "reference_unreadable" as const,
          detail: null,
        };
      }
    }
    return generate(input, reference);
  }),
  "playground.save": query(PlaygroundSaveSchema, async (input) => {
    const { keptImagePath } = await import("../../core/playground/store");
    const path = keptImagePath(input.imageId);
    if (!path) return { ok: false as const, error: tMain("Image not found.") };
    const made = tMain("Made in Playground with {provider} · {model}", {
      provider: tMain(PLAYGROUND_PROVIDER_LABELS[input.provider]),
      model: playgroundModel(input.provider, input.model)?.label ?? input.model,
    });
    try {
      const created = await createManualSave({
        title: titleFor(input.prompt),
        note: `${input.prompt.trim()}\n\n${made}`,
        tags: [tMain("Playground")],
        filePaths: [path],
        inboxChannel: "captures",
      });
      if (!created.ok) return { ok: false as const, error: created.error };
      await rm(path, { force: true });
      return { ok: true as const, id: created.id };
    } catch (error) {
      log.warn("[pond ipc] playground.save failed", error);
      return {
        ok: false as const,
        error: tMain("Couldn't add the image to the Library."),
      };
    }
  }),
  "playground.discard": query(
    z.object({ imageIds: z.array(z.string()).max(100) }),
    async ({ imageIds }) => {
      const { discardImage } = await import("../../core/playground/store");
      await Promise.all(imageIds.map(discardImage));
      return { ok: true as const };
    },
  ),
  "playground.references": query(
    z.object({ text: z.string().max(200) }),
    async ({ text }) => searchReferences(text),
  ),
  "playground.pickLocalImage": query(z.object({}), () => pickLocalImage()),
  "playground.promptHelper": query(z.object({}), async () => {
    const { promptHelper } = await import("../../core/playground/prompt");
    return promptHelper();
  }),
  "playground.improvePrompt": query(PlaygroundImproveSchema, async (input) => {
    const { improvePrompt } = await import("../../core/playground/prompt");
    return improvePrompt(input);
  }),
  "playground.dreaminaLogin": query(z.object({}), async () => {
    const { startDreaminaLogin } =
      await import("../../core/playground/dreamina");
    return startDreaminaLogin();
  }),
  "playground.dreaminaCheckLogin": query(
    z.object({ deviceCode: z.string().regex(/^[\w-]+$/) }),
    async ({ deviceCode }) => {
      const { checkDreaminaLogin } =
        await import("../../core/playground/dreamina");
      return { ok: await checkDreaminaLogin(deviceCode).catch(() => false) };
    },
  ),
} satisfies QueryHandlerMap;
