import { IconContrast, IconDots, IconXmark } from "@pond/icons";
import { Button, Menu, Shimmer, Tooltip, cn, cssVars } from "@pond/ui";
import { useEffect, useState } from "react";
import { useTranslate } from "@/shared/lib/i18n";
import { openSettings } from "@/shared/lib/open-settings";
import { notify } from "@/shared/lib/toast";
import { DREAMINA_WEB_URL, FAILURE_COPY } from "../../lib/failure-copy";
import { jobTitle } from "../../lib/job-title";
import {
  pickAsReference,
  removeJob,
  retryJob,
  saveImage,
  startJob,
  startNanoTask,
} from "../../state/jobs";
import type { PlaygroundJob, PlaygroundResult } from "../../state/jobs";
import { FormingSurface, LandingImage } from "../forming-image";
import { LayerTileFace } from "../layers";
import { ModelBadge, ModelLogo } from "../model-mark";
import { WorkingArc } from "../working-arc";
import styles from "./styles.module.css";

/** Width over height, used to size each tile so a row keeps one height. */
function ratioOf(job: PlaygroundJob, image?: PlaygroundResult): number {
  if (image?.width && image.height) return image.width / image.height;
  const [width, height] = job.ratio.split(":").map(Number);
  return width && height ? width / height : 1;
}

function useElapsed(startedAt: number, running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  return Math.max(0, Math.round((now - startedAt) / 1000));
}

function JobMenu({
  job,
  imageId,
  nanoReady,
}: {
  job: PlaygroundJob;
  imageId: string | null;
  nanoReady: boolean;
}) {
  const t = useTranslate();
  const edits =
    nanoReady && imageId
      ? [
          {
            label: t("Cut Out Subject"),
            onClick: () =>
              startNanoTask({
                jobId: job.id,
                imageId,
                task: "cutout",
                prompt: "",
              }),
          },
          {
            label: t("Split into Layers"),
            onClick: () =>
              startNanoTask({
                jobId: job.id,
                imageId,
                task: "layers",
                prompt: "",
              }),
          },
          { type: "separator" as const },
        ]
      : [];
  return (
    <Menu.Root>
      <Menu.Trigger
        icon
        size="xs"
        variant="secondary"
        aria-label={t("More Actions")}
      >
        <IconDots size={14} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="top" align="end">
          <Menu.Popup>
            <Menu.Items
              items={[
                ...edits,
                {
                  label: t("Run Again"),
                  onClick: () =>
                    startJob({
                      prompt: job.prompt,
                      provider: job.provider,
                      model: job.model,
                      ratio: job.ratio,
                      reference: job.reference,
                      task: job.task,
                      transparent: job.transparent,
                      sourceImageId: job.sourceImageId,
                      mask: job.mask,
                      params: job.params,
                    }),
                },
                { type: "separator" },
                {
                  label: t("Remove"),
                  variant: "destructive",
                  onClick: () => removeJob(job.id),
                },
              ]}
            />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function reportError(id: string, title: string, fallback: string) {
  return (error: string | null) => {
    if (error !== null) {
      notify({ id, title, description: error || fallback });
    }
  };
}

/** A generated image. Hovering the original's thumbnail shows the picture it started from in place. */
function ImageTile({
  job,
  image,
  nanoReady,
  onOpen,
}: {
  job: PlaygroundJob;
  image: PlaygroundResult;
  nanoReady: boolean;
  onOpen: (compare: boolean) => void;
}) {
  const t = useTranslate();
  const [peek, setPeek] = useState(false);
  const reference = job.reference;
  return (
    <figure
      className={styles.tile}
      style={cssVars({ "--ratio": ratioOf(job, image) })}
      data-peek={peek || undefined}
      data-alpha={job.transparent || undefined}
    >
      <Button
        variant="bare"
        className={styles.open}
        aria-label={t("Open Image")}
        onClick={() => onOpen(false)}
      >
        <LandingImage
          className={styles.image}
          src={image.dataUrl}
          alt={jobTitle(job, t)}
          finishedAt={job.finishedAt}
        />
        {reference ? (
          <img
            className={cn(styles.image, styles.original)}
            src={reference.imageUrl}
            alt=""
            decoding="async"
          />
        ) : null}
      </Button>
      {peek ? (
        <span className={styles.badge}>{t("Original Image")}</span>
      ) : image.savedId ? (
        <span className={styles.badge}>{t("In Library")}</span>
      ) : null}
      <div className={styles.corner}>
        <ModelBadge provider={job.provider} model={job.model} />
        {reference ? (
          <Tooltip label={t("Hover to see the original. Click to compare.")}>
            <Button
              variant="bare"
              className={styles.source}
              aria-label={t("Compare with Original")}
              onPointerEnter={() => setPeek(true)}
              onPointerLeave={() => setPeek(false)}
              onFocus={() => setPeek(true)}
              onBlur={() => setPeek(false)}
              onClick={() => onOpen(true)}
            >
              <img src={reference.thumbUrl} alt="" />
              <IconContrast size={12} className={styles["source-icon"]} />
            </Button>
          </Tooltip>
        ) : null}
      </div>
      <figcaption className={styles.bar}>
        <p className={styles.prompt}>{jobTitle(job, t)}</p>
        <div className={styles.actions}>
          {image.savedId ? null : (
            <Button
              size="xs"
              variant="secondary"
              loading={image.saving}
              onClick={() =>
                void saveImage(job.id, image.id).then(
                  reportError(
                    "playground-save",
                    t("Couldn't Add to Library"),
                    t("Try again."),
                  ),
                )
              }
            >
              {t("Add to Library")}
            </Button>
          )}
          <Button
            size="xs"
            variant="secondary"
            disabled={image.saving}
            onClick={() =>
              void pickAsReference(job.id, image.id).then(
                reportError(
                  "playground-reference",
                  t("Couldn't Use as Reference"),
                  t("Try again."),
                ),
              )
            }
          >
            {t("Use as Reference")}
          </Button>
          <span className={styles.spacer} />
          <JobMenu job={job} imageId={image.id} nanoReady={nanoReady} />
        </div>
      </figcaption>
    </figure>
  );
}

/** A layered result: one tile showing every layer stacked, opening the layer view. */
function LayersTile({
  job,
  onOpen,
}: {
  job: PlaygroundJob;
  onOpen: () => void;
}) {
  const t = useTranslate();
  const first = job.images[0];
  const ratio =
    first?.width && first.height ? first.width / first.height : ratioOf(job);
  return (
    <figure
      className={styles.tile}
      style={cssVars({ "--ratio": ratio })}
      data-alpha=""
    >
      <Button
        variant="bare"
        className={styles.open}
        aria-label={t("Open Layers")}
        onClick={onOpen}
      >
        <LayerTileFace job={job} />
      </Button>
      <div className={styles.corner}>
        <ModelBadge provider={job.provider} model={job.model} />
      </div>
      <figcaption className={styles.bar}>
        <p className={styles.prompt}>{jobTitle(job, t)}</p>
        <div className={styles.actions}>
          <span className={styles.spacer} />
          <JobMenu job={job} imageId={null} nanoReady={false} />
        </div>
      </figcaption>
    </figure>
  );
}

/** Seconds a job of this kind usually takes to get most of the way, to pace the fog. */
function paceOf(job: PlaygroundJob): number {
  if (job.task === "layers") return 100;
  if (job.provider === "dreamina") return 35;
  if (job.model.endsWith("flare")) return 8;
  return 20;
}

/** A job in flight: what it starts from, forming in fog, and an honest count of the seconds so far. */
function RunningTile({ job }: { job: PlaygroundJob }) {
  const t = useTranslate();
  const elapsed = useElapsed(job.startedAt, true);
  return (
    <div
      className={cn(styles.tile, styles.pending)}
      style={cssVars({ "--ratio": ratioOf(job) })}
      role="status"
      title={jobTitle(job, t)}
    >
      <FormingSurface
        src={job.reference?.imageUrl ?? null}
        startedAt={job.startedAt}
        tau={paceOf(job)}
      />
      <div className={styles.progress}>
        <span className={styles.mark}>
          <ModelLogo provider={job.provider} size={14} />
          <WorkingArc />
        </span>
        <Shimmer.Root>{t("Making image")}</Shimmer.Root>
        <span className={styles.elapsed}>
          {t("{seconds}s", { seconds: elapsed })}
        </span>
      </div>
    </div>
  );
}

function FailedTile({ job }: { job: PlaygroundJob }) {
  const t = useTranslate();
  const copy = FAILURE_COPY[job.failure?.reason ?? "failed"];
  return (
    <div
      className={cn(styles.tile, styles.failed)}
      style={cssVars({ "--ratio": Math.max(ratioOf(job), 1.4) })}
      role="alert"
    >
      <Tooltip label={t("Remove")}>
        <Button
          icon
          size="xs"
          variant="ghost"
          className={styles.dismiss}
          aria-label={t("Remove")}
          onClick={() => removeJob(job.id)}
        >
          <IconXmark size={14} />
        </Button>
      </Tooltip>
      <div className={styles.note}>
        <p className={styles["failure-title"]}>{t(copy.title)}</p>
        <p className={styles["note-prompt"]}>{t(copy.description)}</p>
        {job.failure?.detail ? (
          <details className={styles.detail}>
            <summary>{t("Details")}</summary>
            <p>{job.failure.detail}</p>
          </details>
        ) : null}
        <div className={styles["failure-actions"]}>
          {copy.action === "settings" ? (
            <Button
              size="xs"
              variant="secondary"
              onClick={() => openSettings("models")}
            >
              {t("Open Settings")}
            </Button>
          ) : null}
          {copy.action === "dreamina-web" ? (
            <Button
              size="xs"
              variant="secondary"
              onClick={() => void window.pond.openExternal(DREAMINA_WEB_URL)}
            >
              {t("Open Dreamina")}
            </Button>
          ) : null}
          <Button size="xs" variant="ghost" onClick={() => retryJob(job.id)}>
            {t("Try Again")}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** All tiles for one request: a placeholder while it runs, its failure, or one tile per image. */
export function JobTiles({
  job,
  unsavedOnly,
  nanoReady,
  onOpen,
}: {
  job: PlaygroundJob;
  unsavedOnly: boolean;
  nanoReady: boolean;
  onOpen: (imageId: string, compare: boolean) => void;
}) {
  if (job.status === "running") return <RunningTile job={job} />;
  if (job.status === "failed") return <FailedTile job={job} />;
  const first = job.images[0];
  if (job.task === "layers" && first) {
    return <LayersTile job={job} onOpen={() => onOpen(first.id, false)} />;
  }
  return (
    <>
      {job.images
        .filter((image) => !unsavedOnly || !image.savedId)
        .map((image) => (
          <ImageTile
            key={image.id}
            job={job}
            image={image}
            nanoReady={nanoReady}
            onOpen={(compare) => onOpen(image.id, compare)}
          />
        ))}
    </>
  );
}
