import { IconXmark } from "@pond/icons";
import {
  Button,
  Empty,
  Loader,
  Select,
  Toggle,
  ToggleGroup,
  Tooltip,
  cssVars,
} from "@pond/ui";
import {
  NANO_BANANA,
  PLAYGROUND_MODELS,
  PLAYGROUND_PROMPT_MAX,
  PLAYGROUND_PROVIDER_LABELS,
  paramsFor,
  playgroundModel,
} from "@shared/playground-contracts";
import type {
  PlaygroundProvider,
  PlaygroundProviderStatus,
  PlaygroundRatio,
} from "@shared/playground-contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { ComposerView } from "@/features/agent";
import { useTranslate } from "@/shared/lib/i18n";
import { notify } from "@/shared/lib/toast";
import {
  patchDraft,
  patchParams,
  startJob,
  usePlayground,
} from "../../state/jobs";
import { JobTiles } from "../gallery-tile";
import { ModelPicker } from "../model-picker";
import { ParamsPicker } from "../params-picker";
import { PromptField } from "../prompt-field";
import { PromptImprover } from "../prompt-improver";
import { ProviderSetup } from "../provider-setup";
import { ReferencePicker } from "../reference-picker";
import { ThinkingGlow } from "../thinking-glow";
import { Viewer } from "../viewer";
import type { ViewerTarget } from "../viewer";
import styles from "./styles.module.css";

const STATUS_KEY = ["playground.status"];

type Filter = "all" | "unsaved";

function isReady(
  statuses: ReadonlyArray<PlaygroundProviderStatus>,
  provider: PlaygroundProvider | null,
): boolean {
  return statuses.some(
    (status) => status.provider === provider && status.state === "ready",
  );
}

/** Playground: every image made so far fills the page, and the prompt floats over it. */
export function PlaygroundView() {
  const t = useTranslate();
  const queryClient = useQueryClient();
  const { draft, jobs } = usePlayground();
  const [filter, setFilter] = useState<Filter>("all");
  const [improving, setImproving] = useState(false);
  /** Counts rewrites, so each one arrives word by word in the prompt box. */
  const [rewrites, setRewrites] = useState(0);
  const [dockHeight, setDockHeight] = useState(0);
  const dockObserver = useRef<ResizeObserver | null>(null);
  /** The prompt box grows with its text, so the wall keeps room to scroll its last row above it. */
  const dockRef = useCallback((node: HTMLDivElement | null) => {
    dockObserver.current?.disconnect();
    dockObserver.current = null;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setDockHeight(entry.borderBoxSize[0]?.blockSize ?? 0);
    });
    observer.observe(node);
    dockObserver.current = observer;
  }, []);
  const [viewing, setViewing] = useState<{
    jobId: string;
    imageId: string;
    compare: boolean;
  } | null>(null);
  const { data: statuses, isError } = useQuery({
    queryKey: STATUS_KEY,
    queryFn: () => window.pond.query("playground.status", {}),
    staleTime: 30_000,
  });
  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: STATUS_KEY });
  }, [queryClient]);

  /** Dreamina's credits change after each run, so recheck providers when a job finishes. */
  const finished = jobs.filter((job) => job.status !== "running").length;
  useEffect(() => {
    if (finished) refresh();
  }, [finished, refresh]);

  const ready = (statuses ?? []).filter((status) => status.state === "ready");

  /** Falls back to the first ready model when the remembered one can't run or no longer exists. */
  useEffect(() => {
    if (!statuses) return;
    const known =
      draft.provider && draft.model
        ? playgroundModel(draft.provider, draft.model)
        : null;
    if (known && isReady(statuses, draft.provider)) return;
    const provider = isReady(statuses, draft.provider)
      ? draft.provider
      : ready[0]?.provider;
    if (!provider) return;
    const model = PLAYGROUND_MODELS[provider][0];
    patchDraft({ provider, model: model.id });
  }, [statuses, draft.provider, draft.model, ready]);

  if (isError) {
    return (
      <div className={styles.root}>
        <Empty.Root role="alert" className={styles.center}>
          <Empty.Title>{t("Couldn't Check Providers")}</Empty.Title>
          <Empty.Description>{t("Try again in a moment.")}</Empty.Description>
          <Empty.Action>
            <Button size="sm" variant="secondary" onClick={refresh}>
              {t("Try Again")}
            </Button>
          </Empty.Action>
        </Empty.Root>
      </div>
    );
  }
  if (!statuses) {
    return (
      <div className={styles.root}>
        <Loader.Root className={styles.center}>
          <Loader.Spinner />
          {t("Checking providers")}
        </Loader.Root>
      </div>
    );
  }

  if (!ready.length) {
    return (
      <div className={styles.root}>
        <div className={styles.setup}>
          <header className={styles.intro}>
            <h1 className={styles.title}>{t("Playground")}</h1>
            <p className={styles.lead}>
              {t(
                "Make images with your own providers and add the ones you like to the Library. Connect one to start.",
              )}
            </p>
          </header>
          <ProviderSetup statuses={statuses} onChanged={refresh} />
        </div>
      </div>
    );
  }

  const model =
    draft.provider && draft.model
      ? playgroundModel(draft.provider, draft.model)
      : null;
  const ratios = model?.ratios ?? [];
  const ratio: PlaygroundRatio = ratios.includes(draft.ratio)
    ? draft.ratio
    : (ratios[0] ?? "1:1");
  const providerReady = isReady(statuses, draft.provider);
  const nanoReady = isReady(statuses, NANO_BANANA.provider);
  const vip = statuses.some(
    (status) => status.provider === "dreamina" && status.vip,
  );
  const params = model ? paramsFor(model, draft.params, vip) : null;
  const prompt = draft.prompt.trim();
  const canSend = Boolean(
    prompt && model && draft.provider && providerReady && !improving,
  );
  const credit = statuses.find(
    (status) => status.provider === "dreamina",
  )?.credit;
  const ratioItems = ratios.map((value) => ({ value, label: value }));

  const imageCount = jobs.reduce((sum, job) => sum + job.images.length, 0);
  const runningCount = jobs.filter((job) => job.status === "running").length;
  const unsavedOnly = filter === "unsaved";
  const visible = unsavedOnly
    ? jobs.filter(
        (job) =>
          job.status !== "done" || job.images.some((image) => !image.savedId),
      )
    : jobs;

  const viewingJob = viewing
    ? jobs.find((job) => job.id === viewing.jobId)
    : undefined;
  const viewingImage = viewingJob?.images.find(
    (image) => image.id === viewing?.imageId,
  );
  const target: ViewerTarget | null =
    viewing && viewingJob && viewingImage
      ? { job: viewingJob, image: viewingImage, compare: viewing.compare }
      : null;

  function send() {
    if (!canSend || !draft.provider || !model) return;
    startJob({
      prompt,
      provider: draft.provider,
      model: model.id,
      ratio,
      reference: draft.reference,
      sourceImageId: draft.reference?.imageId ?? null,
      transparent: params?.transparent ?? false,
      params: params
        ? {
            resolution: params.resolution,
            quality: params.quality,
            thinking: params.thinking,
            count: params.count,
          }
        : null,
    });
    patchDraft({ prompt: "" });
  }

  function improved(next: string, previous: string) {
    patchDraft({ prompt: next });
    setRewrites((count) => count + 1);
    notify({
      id: "playground-improve",
      title: t("Prompt Improved"),
      description: t("Rewritten for {model}.", { model: model?.label ?? "" }),
      action: {
        label: t("Undo"),
        onClick: () => patchDraft({ prompt: previous }),
      },
      timeout: 8000,
    });
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t("Playground")}</h1>
        <span className={styles.count}>
          {runningCount && imageCount
            ? t("{count} images · {running} in progress", {
                count: imageCount,
                running: runningCount,
              })
            : runningCount
              ? t("{running} in progress", { running: runningCount })
              : imageCount
                ? t("{count} images", { count: imageCount })
                : null}
        </span>
        <ToggleGroup
          className={styles.filter}
          aria-label={t("Show")}
          value={[filter]}
          onValueChange={(value) => {
            if (value[0] === "all" || value[0] === "unsaved") {
              setFilter(value[0]);
            }
          }}
        >
          <Toggle type="button" size="sm" value="all">
            {t("All")}
          </Toggle>
          <Toggle type="button" size="sm" value="unsaved">
            {t("Not in Library")}
          </Toggle>
        </ToggleGroup>
      </header>

      <div
        className={styles.scroll}
        style={
          dockHeight
            ? cssVars({ "--dock-height": `${dockHeight}px` })
            : undefined
        }
      >
        {visible.length ? (
          <section className={styles.wall} aria-label={t("Results")}>
            {visible.map((job) => (
              <JobTiles
                key={job.id}
                job={job}
                unsavedOnly={unsavedOnly}
                nanoReady={nanoReady}
                onOpen={(imageId, compare) =>
                  setViewing({ jobId: job.id, imageId, compare })
                }
              />
            ))}
          </section>
        ) : (
          <Empty.Root className={styles.empty}>
            <Empty.Title>
              {jobs.length
                ? t("Everything Is in the Library")
                : t("Nothing Made Yet")}
            </Empty.Title>
            <Empty.Description>
              {jobs.length
                ? t("Images you haven't added to the Library show up here.")
                : t(
                    "Describe an image below. Add a reference from the Library or the computer to edit a picture.",
                  )}
            </Empty.Description>
          </Empty.Root>
        )}
      </div>

      <div ref={dockRef} className={styles.dock}>
        <ComposerView
          className={styles.composer}
          empty={!canSend}
          onSend={send}
          editor={
            <PromptField
              aria-label={t("Prompt")}
              placeholder={t("Describe the image you want")}
              value={draft.prompt}
              reveal={rewrites}
              maxLength={PLAYGROUND_PROMPT_MAX}
              rows={2}
              readOnly={improving}
              onChange={(event) => patchDraft({ prompt: event.target.value })}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  send();
                }
              }}
            />
          }
          leading={
            <>
              <ThinkingGlow active={improving} />
              <ReferencePicker
                onPick={(reference) => patchDraft({ reference })}
              />
              <PromptImprover
                model={model}
                disabled={!prompt || improving}
                input={
                  draft.provider && prompt
                    ? {
                        provider: draft.provider,
                        prompt,
                        ratio,
                        hasReference: Boolean(draft.reference),
                        transparent: params?.transparent ?? false,
                      }
                    : null
                }
                onBusy={setImproving}
                onImproved={improved}
              />
            </>
          }
          toolbar={
            <>
              <ModelPicker
                statuses={statuses}
                provider={draft.provider}
                model={model?.id ?? null}
                onPick={(provider, next) =>
                  patchDraft({ provider, model: next })
                }
                onChanged={refresh}
              />
              <Select.Root
                value={ratio}
                items={ratioItems}
                onValueChange={(value) => {
                  if (value) patchDraft({ ratio: value });
                }}
              >
                <Select.Trigger variant="chip" aria-label={t("Aspect Ratio")}>
                  <Select.Value />
                </Select.Trigger>
                <Select.Portal>
                  <Select.Positioner>
                    <Select.Popup>
                      <Select.Items items={ratioItems} />
                    </Select.Popup>
                  </Select.Positioner>
                </Select.Portal>
              </Select.Root>
              {model && params ? (
                <ParamsPicker
                  model={model}
                  params={params}
                  vip={vip}
                  onChange={patchParams}
                />
              ) : null}
              {draft.provider === "dreamina" &&
              credit !== null &&
              credit !== undefined ? (
                <span className={styles.credit}>
                  {t("{credit} credits", { credit })}
                </span>
              ) : null}
            </>
          }
        >
          {draft.reference ? (
            <div className={styles.reference}>
              <img
                className={styles["reference-image"]}
                src={draft.reference.thumbUrl}
                alt=""
              />
              <span className={styles["reference-label"]}>
                {t("Editing from a reference")}
              </span>
              <Tooltip label={t("Remove Reference")}>
                <Button
                  icon
                  size="xs"
                  variant="ghost"
                  aria-label={t("Remove Reference")}
                  onClick={() => patchDraft({ reference: null })}
                >
                  <IconXmark size={14} />
                </Button>
              </Tooltip>
            </div>
          ) : null}
        </ComposerView>
        {draft.provider ? (
          <p className={styles.notice}>
            {t(
              "Your prompt and reference image are sent to {provider}. It may charge your account.",
              { provider: t(PLAYGROUND_PROVIDER_LABELS[draft.provider]) },
            )}
          </p>
        ) : null}
      </div>

      <Viewer
        target={target}
        nanoReady={nanoReady}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
