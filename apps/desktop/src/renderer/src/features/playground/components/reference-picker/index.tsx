import { IconFolder, IconImagePlus } from "@pond/icons";
import { Button, Empty, Input, Popover, Tooltip } from "@pond/ui";
import type { PlaygroundReference } from "@shared/playground-contracts";
import { useEffect, useState } from "react";
import { pondFileUrl, thumbUrlFor } from "@/features/saves";
import { useTranslate } from "@/shared/lib/i18n";
import { notify } from "@/shared/lib/toast";
import type { PlaygroundReferencePick } from "../../state/jobs";
import styles from "./styles.module.css";

const TILE = 88;

function thumbFor(reference: PlaygroundReference): string {
  return thumbUrlFor(pondFileUrl(reference.id, reference.path), TILE);
}

/** Opens a grid of the Library's images, or a file on the computer, to pick the reference for the next image. */
export function ReferencePicker({
  onPick,
}: {
  onPick: (reference: PlaygroundReferencePick) => void;
}) {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [results, setResults] = useState<Array<PlaygroundReference> | null>(
    null,
  );

  useEffect(() => {
    if (!open) return;
    let current = true;
    const timer = window.setTimeout(() => {
      void window.pond
        .query("playground.references", { text })
        .then((rows) => {
          if (current) setResults(rows);
        })
        .catch(() => {
          if (current) setResults([]);
        });
    }, 150);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [open, text]);

  async function pickLocal() {
    setOpen(false);
    const picked = await window.pond
      .query("playground.pickLocalImage", {})
      .catch(() => null);
    if (picked?.ok) {
      onPick({
        id: "",
        title: picked.title,
        thumbUrl: picked.image.dataUrl,
        imageUrl: picked.image.dataUrl,
        imageId: picked.image.id,
      });
    } else if (!picked || picked.reason === "unreadable") {
      notify({
        id: "playground-local-reference",
        title: t("Couldn't Open the Image"),
        description: t("Choose a PNG, JPEG, WebP or HEIC file under 40 MB."),
      });
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Tooltip label={t("Add a Reference Image")}>
        <Popover.Trigger
          render={
            <Button
              icon
              size="sm"
              variant="secondary"
              rounding="full"
              aria-label={t("Add a Reference Image")}
            />
          }
        >
          <IconImagePlus size={16} />
        </Popover.Trigger>
      </Tooltip>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={8}>
          <Popover.Popup className={styles.popup}>
            <div className={styles.head}>
              <Popover.Title className={styles.title}>
                {t("Reference Image")}
              </Popover.Title>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => void pickLocal()}
              >
                <IconFolder size={14} />
                {t("From Computer")}
              </Button>
            </div>
            <Input.Root size="sm">
              <Input.Field
                aria-label={t("Search Images")}
                placeholder={t("Search…")}
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </Input.Root>
            {results && !results.length ? (
              <Empty.Root className={styles.empty}>
                <Empty.Title>
                  {text ? t("No Matching Images") : t("No Images Yet")}
                </Empty.Title>
                <Empty.Description>
                  {t(
                    "Images you save to the Library show up here. You can also pick one from the computer.",
                  )}
                </Empty.Description>
              </Empty.Root>
            ) : (
              <div className={styles.grid}>
                {(results ?? []).map((reference) => (
                  <Button
                    key={reference.id}
                    variant="bare"
                    className={styles.tile}
                    aria-label={reference.title || t("Untitled Image")}
                    onClick={() => {
                      onPick({
                        id: reference.id,
                        title: reference.title,
                        thumbUrl: thumbFor(reference),
                        imageUrl: pondFileUrl(reference.id, reference.path),
                      });
                      setOpen(false);
                    }}
                  >
                    <img
                      className={styles.image}
                      src={thumbFor(reference)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  </Button>
                ))}
              </div>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
