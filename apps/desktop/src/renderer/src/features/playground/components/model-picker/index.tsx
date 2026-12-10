import { IconCheck, IconChevronDown } from "@pond/icons";
import { Button, Popover } from "@pond/ui";
import {
  PLAYGROUND_MODELS,
  PLAYGROUND_PROVIDER_LABELS,
  PLAYGROUND_PROVIDERS,
  playgroundModel,
} from "@shared/playground-contracts";
import type {
  PlaygroundProvider,
  PlaygroundProviderState,
  PlaygroundProviderStatus,
} from "@shared/playground-contracts";
import { useState } from "react";
import { useTranslate } from "@/shared/lib/i18n";
import { openSettings } from "@/shared/lib/open-settings";
import { DREAMINA_WEB_URL } from "../../lib/failure-copy";
import { DreaminaLogin } from "../dreamina-login";
import { ModelLogo } from "../model-mark";
import styles from "./styles.module.css";

const STATE_NOTES = {
  ready: "",
  missing_key: "No {provider} key yet",
  not_installed: "dreamina-canvas isn't installed",
  signed_out: "Signed out of Dreamina",
} as const satisfies Record<PlaygroundProviderState, string>;

function Fix({
  status,
  onLogin,
  onDone,
}: {
  status: PlaygroundProviderStatus;
  onLogin: () => void;
  onDone: () => void;
}) {
  const t = useTranslate();
  switch (status.state) {
    case "ready":
      return null;
    case "missing_key":
      return (
        <Button
          size="xs"
          variant="secondary"
          onClick={() => {
            onDone();
            openSettings("models");
          }}
        >
          {t("Add Key")}
        </Button>
      );
    case "not_installed":
      return (
        <Button
          size="xs"
          variant="secondary"
          onClick={() => void window.pond.openExternal(DREAMINA_WEB_URL)}
        >
          {t("How to Install")}
        </Button>
      );
    case "signed_out":
      return (
        <Button size="xs" variant="secondary" onClick={onLogin}>
          {t("Sign In")}
        </Button>
      );
  }
}

function isReady(
  statuses: ReadonlyArray<PlaygroundProviderStatus>,
  provider: PlaygroundProvider,
): boolean {
  return statuses.some(
    (status) => status.provider === provider && status.state === "ready",
  );
}

/** Picks the model, and shows for each one whether it can run now and the one step that fixes it. */
export function ModelPicker({
  statuses,
  provider,
  model,
  onPick,
  onChanged,
}: {
  statuses: ReadonlyArray<PlaygroundProviderStatus>;
  provider: PlaygroundProvider | null;
  model: string | null;
  onPick: (provider: PlaygroundProvider, model: string) => void;
  onChanged: () => void;
}) {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const [login, setLogin] = useState(false);
  const current = provider && model ? playgroundModel(provider, model) : null;

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setLogin(false);
      }}
    >
      <Popover.Trigger
        render={<Button size="sm" variant="ghost" className={styles.trigger} />}
        aria-label={t("Model")}
      >
        {provider ? <ModelLogo provider={provider} /> : null}
        {current?.label ?? t("Model")}
        <IconChevronDown size={12} className={styles.chevron} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" align="start" sideOffset={10}>
          <Popover.Popup className={styles.popup}>
            <Popover.Title className={styles.title}>{t("Model")}</Popover.Title>
            {[...PLAYGROUND_PROVIDERS]
              .sort(
                (a, b) =>
                  Number(isReady(statuses, b)) - Number(isReady(statuses, a)),
              )
              .map((id) => {
                const status = statuses.find((row) => row.provider === id);
                const ready = status?.state === "ready";
                return PLAYGROUND_MODELS[id].map((option) => {
                  const selected = id === provider && option.id === model;
                  const note =
                    ready || !status
                      ? t(option.note)
                      : t(STATE_NOTES[status.state], {
                          provider: t(PLAYGROUND_PROVIDER_LABELS[id]),
                        });
                  const body = (
                    <>
                      <ModelLogo provider={id} />
                      <span className={styles.text}>
                        <span className={styles.name}>{option.label}</span>
                        <span className={styles.note}>{note}</span>
                      </span>
                    </>
                  );
                  if (ready) {
                    return (
                      <Button
                        key={option.id}
                        variant="bare"
                        className={styles.row}
                        data-selected={selected || undefined}
                        aria-pressed={selected}
                        onClick={() => {
                          onPick(id, option.id);
                          setOpen(false);
                        }}
                      >
                        {body}
                        {selected ? (
                          <IconCheck size={14} className={styles.check} />
                        ) : null}
                      </Button>
                    );
                  }
                  return (
                    <div key={option.id} className={styles.row} data-off="">
                      {body}
                      {status ? (
                        <Fix
                          status={status}
                          onLogin={() => setLogin(true)}
                          onDone={() => setOpen(false)}
                        />
                      ) : null}
                    </div>
                  );
                });
              })}
            {login ? (
              <div className={styles.login}>
                <DreaminaLogin
                  onSignedIn={() => {
                    setLogin(false);
                    onChanged();
                  }}
                />
              </div>
            ) : null}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
