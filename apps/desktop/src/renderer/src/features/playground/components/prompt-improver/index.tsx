import { IconMagicWand } from "@pond/icons";
import { Button, Tooltip } from "@pond/ui";
import type {
  PlaygroundImproveInput,
  PlaygroundModel,
} from "@shared/playground-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslate } from "@/shared/lib/i18n";
import { openSettings } from "@/shared/lib/open-settings";
import { notify } from "@/shared/lib/toast";
import { WorkingArc } from "../working-arc";
import styles from "./styles.module.css";

const TOAST_ID = "playground-improve";

/**
 * Rewrites the prompt with the Assistant's text model, following the picked
 * image model's own prompting advice. The old prompt stays one click away.
 */
export function PromptImprover({
  model,
  input,
  disabled,
  onBusy,
  onImproved,
}: {
  model: PlaygroundModel | null;
  input: Omit<PlaygroundImproveInput, "modelLabel"> | null;
  disabled: boolean;
  onBusy: (busy: boolean) => void;
  onImproved: (prompt: string, previous: string) => void;
}) {
  const t = useTranslate();
  const [busy, setBusy] = useState(false);
  const { data: helper } = useQuery({
    queryKey: ["playground.promptHelper"],
    queryFn: () => window.pond.query("playground.promptHelper", {}),
    staleTime: 30_000,
  });

  const label = helper
    ? t("Improve the Prompt for {model} with {helper}", {
        model: model?.label ?? "",
        helper: helper.name,
      })
    : t("Improve Prompt");

  async function improve() {
    if (!input || !model) return;
    if (!helper) {
      notify({
        id: TOAST_ID,
        title: t("Choose a Text Model First"),
        description: t(
          "Prompts are rewritten by the Assistant's model. Pick one in Settings.",
        ),
        action: {
          label: t("Open Settings"),
          onClick: () => openSettings("agent-models"),
        },
      });
      return;
    }
    const previous = input.prompt;
    setBusy(true);
    onBusy(true);
    try {
      const result = await window.pond.query("playground.improvePrompt", {
        ...input,
        modelLabel: model.label,
      });
      if (result.ok) {
        onImproved(result.prompt, previous);
      } else {
        notify({
          id: TOAST_ID,
          title: t("Couldn't Improve the Prompt"),
          description:
            result.reason === "no_model"
              ? t("Check the Assistant's model in Settings.")
              : result.detail || t("Try again."),
        });
      }
    } catch (error) {
      notify({
        id: TOAST_ID,
        title: t("Couldn't Improve the Prompt"),
        description: error instanceof Error ? error.message : t("Try again."),
      });
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <span className={styles.root}>
      <Tooltip label={label}>
        <Button
          icon
          size="sm"
          variant="secondary"
          rounding="full"
          aria-label={label}
          aria-busy={busy || undefined}
          disabled={busy || disabled || !input}
          onClick={() => void improve()}
        >
          <IconMagicWand size={16} />
        </Button>
      </Tooltip>
      {busy ? <WorkingArc /> : null}
    </span>
  );
}
