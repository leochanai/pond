import { Button, Dialog } from "@pond/ui";
import { useTranslate } from "@/shared/lib/i18n";

export function DialogLoadError({
  open,
  title,
  onClose,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
}) {
  const t = useTranslate();
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Popup>
          <Dialog.Header>
            <Dialog.Title>{title}</Dialog.Title>
          </Dialog.Header>
          <Dialog.Content>
            <Dialog.Description role="alert">
              {t("This window couldn't load. Reload Pond to try again.")}
            </Dialog.Description>
          </Dialog.Content>
          <Dialog.Footer>
            <Button variant="secondary" onClick={onClose}>
              {t("Cancel")}
            </Button>
            <Button onClick={() => window.location.reload()}>
              {t("Reload")}
            </Button>
          </Dialog.Footer>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
