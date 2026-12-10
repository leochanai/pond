/*
 * The word-by-word arrival is adapted from Cult UI's text-animate "fadeIn" (https://www.cult-ui.com, MIT License).
 * Words only fade and sharpen here, without rising, so they sit exactly where the prompt's own text will be.
 */
import { Input } from "@pond/ui";
import { motion, useReducedMotionConfig } from "motion/react";
import { useMemo, useState } from "react";
import type { ComponentPropsWithoutRef } from "react";
import styles from "./styles.module.css";

const WORD = { duration: 0.4, ease: [0.22, 1, 0.36, 1] } as const;
/** The whole prompt arrives within about this many seconds, however long it is. */
const SPREAD = 0.8;

interface Part {
  text: string;
  /** Its place in the arrival order, or -1 for whitespace, which keeps the lines in place from the start. */
  index: number;
}

function partsOf(text: string): Array<Part> {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
  let words = 0;
  return Array.from(segmenter.segment(text), (part) => {
    /* Punctuation arrives with the words: shown early, it scatters across the box as loose dots. */
    const word = !/^\s+$/.test(part.segment);
    return { text: part.segment, index: word ? words++ : -1 };
  });
}

function Reveal({ text, onDone }: { text: string; onDone: () => void }) {
  const parts = useMemo(() => partsOf(text), [text]);
  const words = parts.filter((part) => part.index >= 0).length;
  const stagger = Math.min(0.03, SPREAD / Math.max(1, words));
  return (
    <div className={styles.reveal} aria-hidden="true">
      {parts.map((part, key) => {
        if (part.index < 0) return part.text;
        const last = part.index === words - 1;
        return (
          <motion.span
            // oxlint-disable-next-line react/no-array-index-key -- the text is fixed for this reveal; parts never move.
            key={key}
            initial={{ opacity: 0, filter: "blur(4px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ ...WORD, delay: part.index * stagger }}
            onAnimationComplete={last ? onDone : undefined}
          >
            {part.text}
          </motion.span>
        );
      })}
    </div>
  );
}

/**
 * The prompt box. Each time `reveal` changes, the current prompt arrives word by word,
 * so a rewrite reads as new text, not a swap. Typing or reduced motion shows it at once.
 */
export function PromptField({
  reveal,
  value,
  onChange,
  ...props
}: Omit<ComponentPropsWithoutRef<"textarea">, "value" | "className"> & {
  value: string;
  reveal: number;
}) {
  const reduced = useReducedMotionConfig() ?? false;
  const [shown, setShown] = useState(reveal);
  const revealing = reveal !== shown && !reduced && Boolean(value);
  return (
    <div className={styles.root} data-revealing={revealing || undefined}>
      <Input.Textarea
        appearance="bare"
        sizing="content"
        className={styles.input}
        value={value}
        onChange={(event) => {
          setShown(reveal);
          onChange?.(event);
        }}
        {...props}
      />
      {revealing ? (
        <Reveal key={reveal} text={value} onDone={() => setShown(reveal)} />
      ) : null}
    </div>
  );
}
