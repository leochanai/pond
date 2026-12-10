import { Button, Settings } from "@pond/ui";
import { requestUpdateCheck } from "@/features/settings/components/update-dialog/session";
import { useUpdateDialog } from "@/features/settings/components/update-dialog/use-update-dialog";
import { useTranslate } from "@/shared/lib/i18n";
import { whatsNewDialog } from "@/shared/state/whats-new";

export function CheckNowRow() {
  const t = useTranslate();
  const dialog = useUpdateDialog();
  const checking = dialog.open && dialog.view?.kind === "checking";

  return (
    <>
      <Settings.ItemDetails>
        <Settings.ItemTitle>{t("Check for Updates")}</Settings.ItemTitle>
        <Settings.ItemDescription>
          {t("Look for a newer build.")}
        </Settings.ItemDescription>
      </Settings.ItemDetails>
      <Settings.ItemControl>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => requestUpdateCheck()}
          disabled={checking}
          loading={checking}
        >
          {t("Check Now")}
        </Button>
      </Settings.ItemControl>
    </>
  );
}

export function WhatsNewRow() {
  const t = useTranslate();
  return (
    <>
      <Settings.ItemDetails>
        <Settings.ItemTitle>{t("What's New")}</Settings.ItemTitle>
        <Settings.ItemDescription>
          {t("Read the release notes for every version of Pond.")}
        </Settings.ItemDescription>
      </Settings.ItemDetails>
      <Settings.ItemControl>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => whatsNewDialog.open()}
        >
          {t("Open")}
        </Button>
      </Settings.ItemControl>
    </>
  );
}
