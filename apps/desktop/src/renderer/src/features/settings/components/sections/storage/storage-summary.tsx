import { Button, Settings } from "@pond/ui";
import { useQueryClient } from "@tanstack/react-query";
import { formatBytes } from "@/shared/lib/format";
import { useTranslate } from "@/shared/lib/i18n";
import { systemLocale } from "@/shared/lib/system-locale";
import { StorageBreakdown } from "./breakdown";
import { refreshStorage, useStorageSnapshot } from "./lib/queries";

export function StorageSummary() {
  const t = useTranslate();
  const query = useStorageSnapshot();
  const client = useQueryClient();
  const data = query.data;
  return (
    <Settings.List>
      <Settings.Item>
        <Settings.ItemDetails>
          <Settings.ItemTitle>{t("Library Size")}</Settings.ItemTitle>
          <Settings.ItemDescription>
            {data
              ? `${formatBytes(data.pondBytes)} used · ${formatBytes(data.deviceFreeBytes)} available of ${formatBytes(data.deviceTotalBytes)} · Updated ${new Date(data.computedAt).toLocaleTimeString(systemLocale, { hour: "numeric", minute: "2-digit" })}`
              : query.isError
                ? "Couldn't measure storage."
                : "Measuring storage"}
          </Settings.ItemDescription>
        </Settings.ItemDetails>
        <Settings.ItemControl>
          <Button
            size="sm"
            variant="secondary"
            loading={query.isFetching}
            onClick={() => void refreshStorage(client)}
          >
            {t("Refresh")}
          </Button>
        </Settings.ItemControl>
      </Settings.Item>
      {data ? <StorageBreakdown breakdown={data.breakdown} /> : null}
    </Settings.List>
  );
}
