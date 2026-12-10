import { IconNote } from "@pond/icons";
import { Chip } from "@pond/ui";
import { useMentionedBy } from "@/features/saves/hooks/use-mentioned-by";
import {
  useRetainedSaves,
  useSavesById,
} from "@/features/saves/hooks/use-saves";
import { openSave } from "@/features/saves/lib/save-nav";
import { displayTitleForSave } from "@/features/saves/lib/text";
import { useTranslate } from "@/shared/lib/i18n";
import { DetailSection } from "../detail-section";
import styles from "./styles.module.css";

/** The Notes that link to this Save with an `@` mention or a `[[` link. */
export function MentionedIn({ saveId }: { saveId: string }) {
  const t = useTranslate();
  const ids = useMentionedBy(saveId);
  useRetainedSaves(ids);
  const notes = useSavesById(ids);
  if (notes.length === 0) return null;
  return (
    <DetailSection title={t("Mentioned In")}>
      <ul className={styles.list} aria-label={t("Mentioned In")}>
        {notes.map((note) => (
          <li key={note.id} className={styles.item}>
            <Chip.Link
              href={`pond://item/${encodeURIComponent(note.id)}`}
              onClick={(event) => {
                event.preventDefault();
                openSave(note.id);
              }}
            >
              <Chip.Icon>
                <IconNote />
              </Chip.Icon>
              <Chip.Label>{displayTitleForSave(note) || "Untitled"}</Chip.Label>
            </Chip.Link>
          </li>
        ))}
      </ul>
    </DetailSection>
  );
}
