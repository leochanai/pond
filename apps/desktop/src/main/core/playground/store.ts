import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { ulid } from "ulid";
import type { PlaygroundImage } from "../../../shared/playground-contracts";

/** Generated images wait here until the user adds them to the Library or leaves them. */
export function playgroundDirectory(): string {
  return join(tmpdir(), "pond-playground");
}

const EXTENSIONS = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
]);

const ID_PATTERN = /^[\w-]+$/;

export interface GeneratedImage {
  bytes: Buffer;
  mimeType: string;
  width: number | null;
  height: number | null;
}

function fileFor(id: string, mimeType: string): string {
  return join(
    playgroundDirectory(),
    `${id}.${EXTENSIONS.get(mimeType) ?? "png"}`,
  );
}

/** Keeps a generated image on disk and returns what the renderer shows. */
export async function keepImage(
  image: GeneratedImage,
): Promise<PlaygroundImage> {
  await mkdir(playgroundDirectory(), { recursive: true });
  const id = `${ulid()}-${EXTENSIONS.get(image.mimeType) ?? "png"}`;
  await writeFile(fileFor(id, image.mimeType), image.bytes);
  const measured =
    image.width && image.height
      ? null
      : await sharp(image.bytes, { failOn: "none" })
          .metadata()
          .catch(() => null);
  return {
    id,
    dataUrl: `data:${image.mimeType};base64,${image.bytes.toString("base64")}`,
    width: image.width ?? measured?.width ?? null,
    height: image.height ?? measured?.height ?? null,
  };
}

/** The file for an image id from `keepImage`, or null for an id it never made. */
export function keptImagePath(id: string): string | null {
  if (!ID_PATTERN.test(id)) return null;
  const extension = id.slice(id.lastIndexOf("-") + 1);
  const mimeType = [...EXTENSIONS].find(([, ext]) => ext === extension)?.[0];
  return mimeType ? fileFor(id, mimeType) : null;
}

export async function discardImage(id: string): Promise<void> {
  const path = keptImagePath(id);
  if (path) await rm(path, { force: true });
}

function mimeTypeFor(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/png";
}

export async function readImageFile(
  path: string,
  size: { width: number | null; height: number | null },
): Promise<GeneratedImage> {
  return { bytes: await readFile(path), mimeType: mimeTypeFor(path), ...size };
}

/** Biggest picture file taken from the computer as a reference. */
const LOCAL_MAX_BYTES = 40 * 1024 * 1024;

/** Other formats sharp reads become PNG, since every provider takes PNG, JPEG and WebP. */
export const LOCAL_IMAGE_EXTENSIONS = [
  "png",
  "jpg",
  "jpeg",
  "webp",
  "heic",
  "heif",
  "avif",
  "gif",
  "tif",
  "tiff",
  "bmp",
];

/**
 * Copies a picture from the computer next to the generated images, so it can
 * be the source of an edit like any of them. Null when it can't be read.
 */
export async function keepLocalImage(
  path: string,
): Promise<PlaygroundImage | null> {
  const bytes = await readFile(path).catch(() => null);
  if (!bytes || bytes.byteLength > LOCAL_MAX_BYTES) return null;
  const mimeType = mimeTypeFor(path);
  const lower = path.toLowerCase();
  const usable = [".png", ".jpg", ".jpeg", ".webp"].some((ext) =>
    lower.endsWith(ext),
  );
  if (usable) {
    const meta = await sharp(bytes, { failOn: "none" })
      .metadata()
      .catch(() => null);
    if (!meta) return null;
    return keepImage({
      bytes,
      mimeType,
      width: meta.width ?? null,
      height: meta.height ?? null,
    });
  }
  const converted = await sharp(bytes, { failOn: "none" })
    .rotate()
    .png()
    .toBuffer({ resolveWithObject: true })
    .catch(() => null);
  if (!converted) return null;
  return keepImage({
    bytes: converted.data,
    mimeType: "image/png",
    width: converted.info.width,
    height: converted.info.height,
  });
}
