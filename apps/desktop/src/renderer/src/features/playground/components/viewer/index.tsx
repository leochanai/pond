import {
  IconEraser,
  IconLayers,
  IconPaintbrush,
  IconScissors,
} from "@pond/icons";
import {
  Button,
  Dialog,
  Input,
  Toggle,
  ToggleGroup,
  Tooltip,
  cssVars,
} from "@pond/ui";
import {
  PLAYGROUND_PROMPT_MAX,
  PLAYGROUND_PROVIDER_LABELS,
  playgroundModel,
} from "@shared/playground-contracts";
import { useState } from "react";
import { useTranslate } from "@/shared/lib/i18n";
import { notify } from "@/shared/lib/toast";
import { jobTitle } from "../../lib/job-title";
import { pickAsReference, saveImage, startNanoTask } from "../../state/jobs";
import type { PlaygroundJob, PlaygroundResult } from "../../state/jobs";
import { CompareSideBySide, CompareSlider } from "../compare";
import { LayerViewerBody } from "../layers";
import { PaintCanvas, maskFor } from "../paint";
import type { Stroke } from "../paint";
import styles from "./styles.module.css";

type Mode = "result" | "slider" | "side";

const MODES: ReadonlyArray<{ value: Mode; label: string }> = [
  { value: "result", label: "Result" },
  { value: "slider", label: "Slide to Compare" },
  { value: "side", label: "Side by Side" },
];

type Tool = "cutout" | "layers" | "paint";

const TOOLS: ReadonlyArray<{
  value: Tool;
  label: string;
  Icon: typeof IconScissors;
}> = [
  { value: "cutout", label: "Cut Out Subject", Icon: IconScissors },
  { value: "layers", label: "Split into Layers", Icon: IconLayers },
  { value: "paint", label: "Repaint Area", Icon: IconPaintbrush },
];

/** Brush widths as a fraction of the image width. */
const BRUSHES: ReadonlyArray<{ value: string; size: number; label: string }> = [
  { value: "small", size: 0.02, label: "Small" },
  { value: "medium", size: 0.045, label: "Medium" },
  { value: "large", size: 0.09, label: "Large" },
];

const PLACEHOLDERS: Record<Tool, string> = {
  cutout: "What to cut out (optional), such as the cat",
  layers: "Name the layers (optional), such as sky, person, text",
  paint: "What should the painted area become?",
};

export interface ViewerTarget {
  job: PlaygroundJob;
  image: PlaygroundResult;
  compare: boolean;
}

function ratioOf(job: PlaygroundJob, image: PlaygroundResult): number {
  if (image.width && image.height) return image.width / image.height;
  const [width, height] = job.ratio.split(":").map(Number);
  return width && height ? width / height : 1;
}

function ViewerBody({
  job,
  image,
  compare,
  nanoReady,
  onClose,
}: ViewerTarget & { nanoReady: boolean; onClose: () => void }) {
  const t = useTranslate();
  const reference = job.reference;
  const [mode, setMode] = useState<Mode>(
    compare && reference ? "slider" : "result",
  );
  const [tool, setTool] = useState<Tool | null>(null);
  const [brush, setBrush] = useState(BRUSHES[1]?.value ?? "medium");
  const [strokes, setStrokes] = useState<Array<Stroke>>([]);
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const ratio = ratioOf(job, image);
  const model = playgroundModel(job.provider, job.model);
  const title = jobTitle(job, t);
  const size =
    image.width && image.height ? `${image.width}×${image.height}` : job.ratio;
  const brushSize = BRUSHES.find((item) => item.value === brush)?.size ?? 0.045;
  const painting = tool === "paint";
  const text = instruction.trim();
  const canRun =
    tool !== null &&
    (tool !== "paint" || (strokes.length > 0 && text.length > 0));

  function pick(next: Tool) {
    setTool(next);
    setInstruction("");
    setStrokes([]);
  }

  async function run() {
    if (!tool || !canRun) return;
    if (tool !== "paint") {
      startNanoTask({
        jobId: job.id,
        imageId: image.id,
        task: tool,
        prompt: text,
      });
      onClose();
      return;
    }
    setBusy(true);
    const mask = await maskFor(image.dataUrl, strokes);
    setBusy(false);
    if (!mask) return;
    startNanoTask({
      jobId: job.id,
      imageId: image.id,
      task: "inpaint",
      prompt: text,
      mask,
    });
    onClose();
  }

  return (
    <div className={styles.viewer} style={cssVars({ "--ratio": ratio })}>
      <div className={styles.stage}>
        {painting ? (
          <PaintCanvas
            src={image.dataUrl}
            ratio={ratio}
            brush={brushSize}
            strokes={strokes}
            onStrokes={setStrokes}
            alt={title}
          />
        ) : reference && mode === "slider" ? (
          <CompareSlider
            before={reference.imageUrl}
            after={image.dataUrl}
            ratio={ratio}
            alt={title}
          />
        ) : reference && mode === "side" ? (
          <CompareSideBySide
            before={reference.imageUrl}
            after={image.dataUrl}
            ratio={ratio}
            alt={title}
          />
        ) : (
          <img
            className={styles.image}
            src={image.dataUrl}
            alt={title}
            data-alpha={job.transparent || undefined}
          />
        )}
      </div>
      <footer className={styles.footer}>
        <div className={styles.row}>
          <div className={styles.info}>
            <Dialog.Title className={styles.prompt}>{title}</Dialog.Title>
            <p className={styles.meta}>
              {t(PLAYGROUND_PROVIDER_LABELS[job.provider])} ·{" "}
              {model?.label ?? job.model} · {size}
            </p>
          </div>
          {reference && !painting ? (
            <ToggleGroup
              aria-label={t("Compare with Original")}
              value={[mode]}
              onValueChange={(value) => {
                const next = MODES.find((item) => item.value === value[0]);
                if (next) setMode(next.value);
              }}
            >
              {MODES.map(({ value, label }) => (
                <Toggle key={value} type="button" size="sm" value={value}>
                  {t(label)}
                </Toggle>
              ))}
            </ToggleGroup>
          ) : null}
          <div className={styles.actions}>
            <Button
              size="sm"
              variant="secondary"
              disabled={Boolean(image.savedId)}
              loading={image.saving}
              onClick={() =>
                void saveImage(job.id, image.id).then((error) => {
                  if (error !== null) {
                    notify({
                      id: "playground-save",
                      title: t("Couldn't Add to Library"),
                      description: error || t("Try again."),
                    });
                  }
                })
              }
            >
              {image.savedId ? t("In Library") : t("Add to Library")}
            </Button>
            <Dialog.Close
              render={<Button size="sm" variant="secondary" />}
              onClick={() =>
                void pickAsReference(job.id, image.id).then((error) => {
                  if (error !== null) {
                    notify({
                      id: "playground-reference",
                      title: t("Couldn't Use as Reference"),
                      description: error || t("Try again."),
                    });
                  }
                })
              }
            >
              {t("Use as Reference")}
            </Dialog.Close>
            <Dialog.Close render={<Button size="sm" variant="ghost" />}>
              {t("Close")}
            </Dialog.Close>
          </div>
        </div>
        <div className={styles.tools}>
          {tool === null ? (
            <>
              <span className={styles.label}>Nano Banana 3</span>
              {TOOLS.map(({ value, label, Icon }) => (
                <Button
                  key={value}
                  size="sm"
                  variant="ghost"
                  disabled={!nanoReady}
                  onClick={() => pick(value)}
                >
                  <Icon size={14} />
                  {t(label)}
                </Button>
              ))}
              {nanoReady ? null : (
                <span className={styles.hint}>
                  {t("Needs a paid Gemini key")}
                </span>
              )}
            </>
          ) : (
            <>
              {painting ? (
                <>
                  <ToggleGroup
                    aria-label={t("Brush Size")}
                    value={[brush]}
                    onValueChange={(value) => {
                      if (value[0]) setBrush(value[0]);
                    }}
                  >
                    {BRUSHES.map(({ value, label }) => (
                      <Toggle key={value} type="button" size="sm" value={value}>
                        {t(label)}
                      </Toggle>
                    ))}
                  </ToggleGroup>
                  <Tooltip label={t("Clear Brush")}>
                    <Button
                      icon
                      size="sm"
                      variant="ghost"
                      aria-label={t("Clear Brush")}
                      disabled={!strokes.length}
                      onClick={() => setStrokes([])}
                    >
                      <IconEraser size={14} />
                    </Button>
                  </Tooltip>
                </>
              ) : null}
              <Input.Root size="sm" className={styles.field}>
                <Input.Field
                  aria-label={t(PLACEHOLDERS[tool])}
                  placeholder={t(PLACEHOLDERS[tool])}
                  value={instruction}
                  maxLength={PLAYGROUND_PROMPT_MAX}
                  autoFocus={!painting}
                  onChange={(event) =>
                    setInstruction(event.currentTarget.value)
                  }
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      void run();
                    }
                  }}
                />
              </Input.Root>
              <Button size="sm" variant="ghost" onClick={() => setTool(null)}>
                {t("Cancel")}
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={!canRun}
                loading={busy}
                onClick={() => void run()}
              >
                {t(
                  tool === "paint"
                    ? "Repaint"
                    : tool === "cutout"
                      ? "Cut Out"
                      : "Split",
                )}
              </Button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}

/** A generated image at full size. Edits made from a reference open beside their original. */
export function Viewer({
  target,
  nanoReady,
  onClose,
}: {
  target: ViewerTarget | null;
  nanoReady: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog.Root
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup variant="media">
          {target?.job.task === "layers" ? (
            <LayerViewerBody key={target.job.id} job={target.job} />
          ) : target ? (
            <ViewerBody
              key={`${target.image.id}-${target.compare}`}
              {...target}
              nanoReady={nanoReady}
              onClose={onClose}
            />
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
