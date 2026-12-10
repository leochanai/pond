import { IconSliders } from "@pond/icons";
import { Button, Popover, Select, Switch, Toggle, ToggleGroup } from "@pond/ui";
import type {
  PlaygroundModel,
  PlaygroundParamPicks,
  PlaygroundParams,
  PlaygroundQuality,
  PlaygroundThinking,
} from "@shared/playground-contracts";
import { useId } from "react";
import type { ReactNode } from "react";
import { useTranslate } from "@/shared/lib/i18n";
import styles from "./styles.module.css";

const QUALITY_LABELS = {
  auto: "Auto",
  low: "Low",
  medium: "Medium",
  high: "High",
} as const satisfies Record<PlaygroundQuality, string>;

const THINKING_LABELS = {
  auto: "Auto",
  minimal: "Minimal",
  medium: "Medium",
  high: "High",
} as const satisfies Record<PlaygroundThinking, string>;

function Section({
  label,
  note,
  children,
}: {
  label: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.section}>
      <h3 className={styles.label}>{label}</h3>
      {children}
      {note ? <p className={styles.note}>{note}</p> : null}
    </section>
  );
}

/** Everything a model lets you set past the prompt and ratio: resolution, quality, thinking, count and background. */
export function ParamsPicker({
  model,
  params,
  vip,
  onChange,
}: {
  model: PlaygroundModel;
  /** The picks already fitted to this model. */
  params: PlaygroundParams;
  /** Dreamina membership, which unlocks its larger sizes. */
  vip: boolean;
  onChange: (patch: Partial<PlaygroundParamPicks>) => void;
}) {
  const t = useTranslate();
  const switchId = useId();
  const resolution = model.resolutions.find(
    (option) => option.value === params.resolution,
  );
  const counts = Array.from({ length: model.maxCount }, (_, index) => ({
    value: String(index + 1),
    label: String(index + 1),
  }));
  const summary = [
    params.resolution,
    model.qualities.length && params.quality !== "auto"
      ? t(QUALITY_LABELS[params.quality])
      : null,
    model.thinking.length && params.thinking !== "auto"
      ? t("Thinking: {level}", { level: t(THINKING_LABELS[params.thinking]) })
      : null,
    params.transparent ? t("Transparent") : null,
    params.count > 1 ? `×${params.count}` : null,
  ].filter(Boolean);

  return (
    <Popover.Root>
      <Popover.Trigger
        render={<Button size="sm" variant="ghost" className={styles.trigger} />}
        aria-label={t("Image Settings")}
      >
        <IconSliders size={14} className={styles.icon} />
        {summary.join(" · ")}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" align="end" sideOffset={10}>
          <Popover.Popup className={styles.popup}>
            <Popover.Title className={styles.title}>
              {t("Image Settings")}
            </Popover.Title>
            <Section
              label={t("Resolution")}
              note={
                resolution?.vip && !vip
                  ? t("Dreamina members")
                  : resolution
                    ? t(resolution.note)
                    : undefined
              }
            >
              <ToggleGroup
                className={styles.group}
                aria-label={t("Resolution")}
                value={[params.resolution]}
                onValueChange={(value) => {
                  if (value[0]) onChange({ resolution: value[0] });
                }}
              >
                {model.resolutions.map((option) => (
                  <Toggle
                    key={option.value}
                    type="button"
                    size="sm"
                    value={option.value}
                    disabled={Boolean(option.vip) && !vip}
                  >
                    {option.value}
                  </Toggle>
                ))}
              </ToggleGroup>
            </Section>
            {model.qualities.length ? (
              <Section
                label={t("Quality")}
                note={t("Lower quality costs less and finishes sooner.")}
              >
                <ToggleGroup
                  className={styles.group}
                  aria-label={t("Quality")}
                  value={[params.quality]}
                  onValueChange={(value) => {
                    const next = model.qualities.find(
                      (option) => option === value[0],
                    );
                    if (next) onChange({ quality: next });
                  }}
                >
                  {model.qualities.map((option) => (
                    <Toggle key={option} type="button" size="sm" value={option}>
                      {t(QUALITY_LABELS[option])}
                    </Toggle>
                  ))}
                </ToggleGroup>
              </Section>
            ) : null}
            {model.thinking.length ? (
              <Section
                label={t("Thinking")}
                note={t(
                  "More thinking follows long or tricky prompts better, but takes longer.",
                )}
              >
                <ToggleGroup
                  className={styles.group}
                  aria-label={t("Thinking")}
                  value={[params.thinking]}
                  onValueChange={(value) => {
                    const next = model.thinking.find(
                      (option) => option === value[0],
                    );
                    if (next) onChange({ thinking: next });
                  }}
                >
                  {model.thinking.map((option) => (
                    <Toggle key={option} type="button" size="sm" value={option}>
                      {t(THINKING_LABELS[option])}
                    </Toggle>
                  ))}
                </ToggleGroup>
              </Section>
            ) : null}
            {model.maxCount > 1 ? (
              <Section
                label={t("Number of Images")}
                note={t("Each image is charged separately.")}
              >
                <Select.Root
                  value={String(params.count)}
                  items={counts}
                  onValueChange={(value) => {
                    if (value) onChange({ count: Number(value) });
                  }}
                >
                  <Select.Trigger size="sm" aria-label={t("Number of Images")}>
                    <Select.Value />
                  </Select.Trigger>
                  <Select.Portal>
                    <Select.Positioner>
                      <Select.Popup>
                        <Select.Items items={counts} />
                      </Select.Popup>
                    </Select.Positioner>
                  </Select.Portal>
                </Select.Root>
              </Section>
            ) : null}
            <div className={styles.switch}>
              <label className={styles.label} htmlFor={switchId}>
                {t("Transparent Background")}
              </label>
              <Switch.Root
                id={switchId}
                checked={params.transparent}
                onCheckedChange={(checked) =>
                  onChange({ transparent: checked })
                }
              />
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
