/*
 * Adapted from Cilo's working-arc (https://cilo.sh, MIT License, © Preline Labs),
 * rewritten with CSS Modules and Pond tokens.
 */
import { cn } from "@pond/ui";
import styles from "./styles.module.css";

/** SVG has no conic paint, so the arc is this many dashes of one circle, each a step further round and fainter. */
const STEPS = 28;
const SWEEP = 140;
const DASHES = Array.from({ length: STEPS }, (_, step) => step);

/**
 * A thin arc turning round its positioned parent while an AI task runs: full at its head,
 * gone by 140 degrees. It holds still when the person asks for less motion.
 */
export function WorkingArc({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn(styles.arc, className)}>
      <svg className={styles.ring}>
        {DASHES.map((step) => (
          <circle
            key={step}
            cx="50%"
            cy="50%"
            r="47.5%"
            strokeWidth={1.5}
            pathLength={360}
            strokeDasharray={`${SWEEP / STEPS} 360`}
            strokeDashoffset={(-SWEEP * step) / STEPS}
            strokeOpacity={1 - (step + 0.5) / STEPS}
          />
        ))}
      </svg>
    </span>
  );
}
