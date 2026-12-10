import { IconClock, IconXmark } from "@pond/icons";
import { Button, Reveal } from "@pond/ui";
import { useTranslate } from "@/shared/lib/i18n";
import styles from "./styles.module.css";

export function QueuedMessage({
  content,
  onSendNow,
  onRemove,
}: {
  content: string | null;
  onSendNow: () => void;
  onRemove: () => void;
}) {
  const t = useTranslate();
  return (
    <Reveal visible={content !== null} initial={false}>
      <div className={styles.queued} role="status">
        <IconClock size={12} className={styles.icon} />
        <span className={styles.label}>{t("Queued")}</span>
        <span className={styles.text} title={content ?? undefined}>
          {content}
        </span>
        <Button size="xs" variant="ghost" onClick={onSendNow}>
          {t("Send Now")}
        </Button>
        <Button
          icon
          size="xs"
          variant="ghost"
          aria-label={t("Remove queued message")}
          onClick={onRemove}
        >
          <IconXmark size={12} />
        </Button>
      </div>
    </Reveal>
  );
}
