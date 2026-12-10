import { cssVars } from "@pond/ui";
import { useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { useTranslate } from "@/shared/lib/i18n";
import styles from "./styles.module.css";

interface CompareProps {
  before: string;
  after: string;
  /** Width over height of the result. */
  ratio: number;
  alt: string;
}

function clamp(value: number): number {
  return Math.min(100, Math.max(0, value));
}

/** Where the line moves for a key, or null for keys it ignores. */
function stepFor(key: string, value: number): number | null {
  switch (key) {
    case "ArrowLeft":
      return value - 5;
    case "ArrowRight":
      return value + 5;
    case "Home":
      return 0;
    case "End":
      return 100;
    default:
      return null;
  }
}

/** The original on the left, the result on the right, split by a line you drag or move with the arrow keys. */
export function CompareSlider({ before, after, ratio, alt }: CompareProps) {
  const t = useTranslate();
  const frame = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(50);

  function follow(event: PointerEvent<HTMLDivElement>) {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect?.width) return;
    setSplit(clamp(((event.clientX - rect.left) / rect.width) * 100));
  }

  function step(event: KeyboardEvent<HTMLDivElement>) {
    const next = stepFor(event.key, split);
    if (next === null) return;
    event.preventDefault();
    setSplit(clamp(next));
  }

  return (
    <div
      ref={frame}
      className={styles.slider}
      style={cssVars({ "--ratio": ratio, "--split": `${split}%` })}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        follow(event);
      }}
      onPointerMove={(event) => {
        if (event.buttons) follow(event);
      }}
    >
      <img className={styles.layer} src={before} alt="" draggable={false} />
      <img
        className={`${styles.layer} ${styles.after}`}
        src={after}
        alt={alt}
        draggable={false}
      />
      <span className={styles.label} data-side="before">
        {t("Original Image")}
      </span>
      <span className={styles.label} data-side="after">
        {t("Result")}
      </span>
      <div
        className={styles.handle}
        role="slider"
        tabIndex={0}
        aria-label={t("Compare with Original")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(split)}
        onKeyDown={step}
      />
    </div>
  );
}

/** The original and the result next to each other, each at its own shape. */
export function CompareSideBySide({ before, after, alt }: CompareProps) {
  const t = useTranslate();
  return (
    <div className={styles.side}>
      <figure className={styles.panel}>
        <img src={before} alt="" />
        <figcaption>{t("Original Image")}</figcaption>
      </figure>
      <figure className={styles.panel}>
        <img src={after} alt={alt} />
        <figcaption>{t("Result")}</figcaption>
      </figure>
    </div>
  );
}
