import type { Translate } from "@shared/i18n";
import type { PlaygroundJob } from "../state/jobs";

/** What a job made, in words: the prompt, or the edit it ran when the prompt alone wouldn't say. */
export function jobTitle(job: PlaygroundJob, t: Translate): string {
  switch (job.task) {
    case "cutout":
      return job.prompt
        ? t("Cut out {subject}", { subject: job.prompt })
        : t("Cut Out Subject");
    case "layers":
      return job.prompt
        ? t("Layers: {elements}", { elements: job.prompt })
        : t("Split into Layers");
    case "inpaint":
      return t("Repainted: {change}", { change: job.prompt });
    case "generate":
      return job.prompt;
  }
}
