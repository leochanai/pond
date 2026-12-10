import { IconEye, IconEyeSlash } from "@pond/icons";
import {
  Button,
  Dialog,
  Toggle,
  ToggleGroup,
  Tooltip,
  cssVars,
} from "@pond/ui";
import { layerNames } from "@shared/playground-contracts";
import { useState } from "react";
import { useTranslate } from "@/shared/lib/i18n";
import { notify } from "@/shared/lib/toast";
import { jobTitle } from "../../lib/job-title";
import { saveImage } from "../../state/jobs";
import type { PlaygroundJob, PlaygroundResult } from "../../state/jobs";
import styles from "./styles.module.css";

function ratioOf(image: PlaygroundResult | undefined): number {
  return image?.width && image.height ? image.width / image.height : 1;
}

/** Uses the names typed for the split when the model returned one layer per name. */
function layerName(
  job: PlaygroundJob,
  index: number,
  t: ReturnType<typeof useTranslate>,
): string {
  if (index === 0) return t("Background");
  const names = layerNames(job.prompt);
  const named =
    names.length === job.images.length - 1 ? names[index - 1] : null;
  return named ?? t("Layer {number}", { number: index });
}

/** The layers stacked back to front. Spread, they fan out in depth so each one reads on its own. */
function LayerStack({
  layers,
  hidden,
  spread,
  focus,
}: {
  layers: ReadonlyArray<PlaygroundResult>;
  hidden?: ReadonlySet<string>;
  spread?: boolean;
  focus?: string | null;
}) {
  return (
    <div
      className={styles.stack}
      data-spread={spread || undefined}
      style={cssVars({
        "--ratio": ratioOf(layers[0]),
        "--count": layers.length,
      })}
    >
      <div className={styles.space}>
        {layers.map((layer, index) => (
          <img
            key={layer.id}
            className={styles.layer}
            src={layer.dataUrl}
            alt=""
            draggable={false}
            data-hidden={hidden?.has(layer.id) || undefined}
            data-dim={(focus && focus !== layer.id) || undefined}
            style={cssVars({ "--index": index })}
          />
        ))}
      </div>
    </div>
  );
}

/** A layered result on the wall: all layers stacked into one picture, with how many there are. */
export function LayerTileFace({ job }: { job: PlaygroundJob }) {
  const t = useTranslate();
  return (
    <>
      <LayerStack layers={job.images} />
      <span className={styles.count}>
        {t("{count} layers", { count: job.images.length })}
      </span>
    </>
  );
}

/** Opens a layered result: spread the stack, hide layers, and add any of them to the Library. */
export function LayerViewerBody({ job }: { job: PlaygroundJob }) {
  const t = useTranslate();
  const [spread, setSpread] = useState(true);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [focus, setFocus] = useState<string | null>(null);
  const title = jobTitle(job, t);
  const unsaved = job.images.filter((image) => !image.savedId);

  function save(images: ReadonlyArray<PlaygroundResult>) {
    for (const image of images) {
      const index = job.images.indexOf(image);
      void saveImage(
        job.id,
        image.id,
        `${title} · ${layerName(job, index, t)}`,
      ).then((error) => {
        if (error !== null) {
          notify({
            id: "playground-save",
            title: t("Couldn't Add to Library"),
            description: error || t("Try again."),
          });
        }
      });
    }
  }

  return (
    <div className={styles.viewer}>
      <div className={styles.stage}>
        <LayerStack
          layers={job.images}
          hidden={hidden}
          spread={spread}
          focus={focus}
        />
      </div>
      <aside className={styles.panel}>
        <header className={styles.head}>
          <Dialog.Title className={styles.title}>{title}</Dialog.Title>
          <ToggleGroup
            aria-label={t("View")}
            value={[spread ? "spread" : "flat"]}
            onValueChange={(value) => setSpread(value[0] === "spread")}
          >
            <Toggle type="button" size="sm" value="spread">
              {t("Spread")}
            </Toggle>
            <Toggle type="button" size="sm" value="flat">
              {t("Flat")}
            </Toggle>
          </ToggleGroup>
        </header>
        <ol className={styles.list}>
          {job.images
            .map((image, index) => ({ image, index }))
            .reverse()
            .map(({ image, index }) => {
              const off = hidden.has(image.id);
              return (
                <li
                  key={image.id}
                  className={styles.row}
                  onPointerEnter={() => setFocus(image.id)}
                  onPointerLeave={() => setFocus(null)}
                >
                  <img className={styles.thumb} src={image.dataUrl} alt="" />
                  <span className={styles.name} data-off={off || undefined}>
                    {layerName(job, index, t)}
                  </span>
                  <Tooltip label={off ? t("Show Layer") : t("Hide Layer")}>
                    <Button
                      icon
                      size="xs"
                      variant="ghost"
                      aria-label={off ? t("Show Layer") : t("Hide Layer")}
                      aria-pressed={!off}
                      onClick={() => {
                        const next = new Set(hidden);
                        if (off) next.delete(image.id);
                        else next.add(image.id);
                        setHidden(next);
                      }}
                    >
                      {off ? <IconEyeSlash size={14} /> : <IconEye size={14} />}
                    </Button>
                  </Tooltip>
                  <Button
                    size="xs"
                    variant={image.savedId ? "ghost" : "secondary"}
                    disabled={Boolean(image.savedId)}
                    loading={image.saving}
                    onClick={() => save([image])}
                  >
                    {image.savedId ? t("In Library") : t("Add")}
                  </Button>
                </li>
              );
            })}
        </ol>
        <footer className={styles.actions}>
          <Button
            size="sm"
            variant="secondary"
            disabled={!unsaved.length}
            onClick={() => save(unsaved)}
          >
            {t("Add All to Library")}
          </Button>
          <Dialog.Close render={<Button size="sm" variant="ghost" />}>
            {t("Close")}
          </Dialog.Close>
        </footer>
      </aside>
    </div>
  );
}
