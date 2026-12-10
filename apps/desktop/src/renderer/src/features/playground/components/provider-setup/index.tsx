import { Badge, Button } from "@pond/ui";
import { PLAYGROUND_PROVIDER_LABELS } from "@shared/playground-contracts";
import type {
  PlaygroundProvider,
  PlaygroundProviderState,
  PlaygroundProviderStatus,
} from "@shared/playground-contracts";
import { useTranslate } from "@/shared/lib/i18n";
import { openSettings } from "@/shared/lib/open-settings";
import { DREAMINA_WEB_URL } from "../../lib/failure-copy";
import { DreaminaLogin } from "../dreamina-login";
import styles from "./styles.module.css";

const KEY_URLS = {
  openai: "https://platform.openai.com/api-keys",
  gemini: "https://aistudio.google.com/apikey",
  dreamina: DREAMINA_WEB_URL,
} as const satisfies Record<PlaygroundProvider, string>;

const DESCRIPTIONS = {
  openai: "Uses the OpenAI key from Settings › Providers.",
  gemini: "Uses the Gemini key from Settings › Providers.",
  dreamina:
    "Uses the dreamina-canvas command on this computer and your Dreamina credits.",
} as const satisfies Record<PlaygroundProvider, string>;

const STATE_LABELS = {
  ready: "Ready",
  missing_key: "No Key",
  not_installed: "Not Installed",
  signed_out: "Signed Out",
} as const satisfies Record<PlaygroundProviderState, string>;

function ProviderAction({
  status,
  onChanged,
}: {
  status: PlaygroundProviderStatus;
  onChanged: () => void;
}) {
  const t = useTranslate();
  switch (status.state) {
    case "ready":
      return null;
    case "missing_key":
      return (
        <div className={styles.actions}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => openSettings("models")}
          >
            {t("Add Key in Settings")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              void window.pond.openExternal(KEY_URLS[status.provider])
            }
          >
            {t("Get a Key")}
          </Button>
        </div>
      );
    case "not_installed":
      return (
        <div className={styles.actions}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void window.pond.openExternal(DREAMINA_WEB_URL)}
          >
            {t("Open Dreamina")}
          </Button>
          <Button size="sm" variant="ghost" onClick={onChanged}>
            {t("Check Again")}
          </Button>
        </div>
      );
    case "signed_out":
      return <DreaminaLogin onSignedIn={onChanged} />;
  }
}

/** One row per provider: whether it can make images now, and the step that gets it there. */
export function ProviderSetup({
  statuses,
  onChanged,
}: {
  statuses: ReadonlyArray<PlaygroundProviderStatus>;
  onChanged: () => void;
}) {
  const t = useTranslate();
  return (
    <ul className={styles.list} aria-label={t("Providers")}>
      {statuses.map((status) => (
        <li key={status.provider} className={styles.row}>
          <div className={styles.heading}>
            <span className={styles.name}>
              {t(PLAYGROUND_PROVIDER_LABELS[status.provider])}
            </span>
            <Badge tone={status.state === "ready" ? "accent" : "neutral"}>
              {t(STATE_LABELS[status.state])}
            </Badge>
          </div>
          <p className={styles.description}>
            {t(DESCRIPTIONS[status.provider])}
          </p>
          <ProviderAction status={status} onChanged={onChanged} />
        </li>
      ))}
    </ul>
  );
}
