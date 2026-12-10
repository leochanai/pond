import { IconPlus } from "@pond/icons";
import { Chip } from "@pond/ui";
import { useTranslate } from "@/shared/lib/i18n";
import styles from "./styles.module.css";

export function SuggestedTags() {
  const t = useTranslate();
  return (
    <span className={styles.tags}>
      <Chip.Root>
        <Chip.Item tone="tag">{t("Travel")}</Chip.Item>
        <Chip.Action tone="suggested" tabIndex={-1}>
          <IconPlus size={10} />
          {t("Beach")}
        </Chip.Action>
      </Chip.Root>
      <span className={styles.ghosts}>
        <span />
        <span />
      </span>
    </span>
  );
}
