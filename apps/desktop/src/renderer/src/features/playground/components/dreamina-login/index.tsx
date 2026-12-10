import { Button } from "@pond/ui";
import { useEffect, useState } from "react";
import { useTranslate } from "@/shared/lib/i18n";
import styles from "./styles.module.css";

const CHECK_MS = 3000;

type Step =
  | { kind: "idle" }
  | { kind: "starting" }
  | { kind: "waiting"; url: string; code: string; deviceCode: string }
  | { kind: "failed" };

/** Signs in to Dreamina inside Pond: shows the code, opens the page, and waits for the CLI to confirm. */
export function DreaminaLogin({ onSignedIn }: { onSignedIn: () => void }) {
  const t = useTranslate();
  const [step, setStep] = useState<Step>({ kind: "idle" });

  useEffect(() => {
    if (step.kind !== "waiting") return;
    let current = true;
    const timer = window.setInterval(() => {
      void window.pond
        .query("playground.dreaminaCheckLogin", {
          deviceCode: step.deviceCode,
        })
        .then((result) => {
          if (current && result.ok) onSignedIn();
        });
    }, CHECK_MS);
    return () => {
      current = false;
      window.clearInterval(timer);
    };
  }, [step, onSignedIn]);

  async function start() {
    setStep({ kind: "starting" });
    const result = await window.pond
      .query("playground.dreaminaLogin", {})
      .catch(() => null);
    if (!result?.ok) {
      setStep({ kind: "failed" });
      return;
    }
    setStep({ kind: "waiting", ...result });
    void window.pond.openExternal(result.url);
  }

  if (step.kind === "waiting") {
    return (
      <div className={styles.root} role="status">
        <p className={styles.text}>
          {t("Confirm this code on the Dreamina page that opened:")}
        </p>
        <code className={styles.code}>{step.code}</code>
        <div className={styles.actions}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void window.pond.openExternal(step.url)}
          >
            {t("Open Page Again")}
          </Button>
          <span className={styles.hint}>{t("Waiting for sign-in")}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.actions}>
      <Button
        size="sm"
        variant="secondary"
        loading={step.kind === "starting"}
        onClick={() => void start()}
      >
        {t("Sign In to Dreamina")}
      </Button>
      {step.kind === "failed" ? (
        <span className={styles.hint} role="alert">
          {t(
            "Couldn't start sign-in. Run dreamina-canvas auth login in Terminal instead.",
          )}
        </span>
      ) : null}
    </div>
  );
}
