import { Empty, Loader } from "@pond/ui";
import { useTranslate } from "@/shared/lib/i18n";
import styles from "./styles.module.css";

export function SourcesLoading() {
  const t = useTranslate();
  return (
    <Empty.Root
      className={styles.root}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <Empty.Media>
        <Loader.Spinner />
      </Empty.Media>
      <Empty.Title>{t("Loading Sources")}</Empty.Title>
    </Empty.Root>
  );
}
