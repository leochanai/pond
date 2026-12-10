import { InspectorTextField } from "@/shared/components/inspector-text-field";
import type { InspectorDrafts } from "@/shared/components/inspector-text-field";
import { useTranslate } from "@/shared/lib/i18n";
import { DetailSection } from "../detail-section";
import styles from "./styles.module.css";

export function SaveNote({
  value,
  drafts,
  cacheKey,
  commit,
}: {
  value: string | null;
  drafts: InspectorDrafts;
  cacheKey: string;
  commit: (value: string) => Promise<void>;
}) {
  const t = useTranslate();
  return (
    <DetailSection title={t("Note")}>
      <InspectorTextField
        className={styles.field}
        drafts={drafts}
        cacheKey={cacheKey}
        label="Notes"
        value={value}
        multiline
        variant="raised"
        padding="compact"
        placeholder={t("Add a note")}
        commit={commit}
      />
    </DetailSection>
  );
}
