import type { ThemeDef } from "@pond/schema/db";
import { useTranslate } from "@/shared/lib/i18n";
import styles from "./styles.module.css";

export function ThemeChip({ def }: { def: ThemeDef }) {
  const t = useTranslate();
  return (
    <span
      aria-hidden
      className={styles.chip}
      style={{ background: def.background, color: def.accent }}
    >
      {t("Aa")}
    </span>
  );
}
