import { IconMagnifier } from "@pond/icons";
import { Button, Tooltip } from "@pond/ui";
import { commandMenu } from "@/features/library/state/command-menu";
import { ShortcutKeys } from "@/shared/components/shortcut-keys";
import { useTranslate } from "@/shared/lib/i18n";

export function SearchButton() {
  const t = useTranslate();
  return (
    <Tooltip label="Search" shortcut={<ShortcutKeys id="library.search" />}>
      <Button
        icon
        size="sm"
        variant="ghost"
        aria-label={t("Search Pond")}
        onClick={() => commandMenu.open()}
      >
        <IconMagnifier />
      </Button>
    </Tooltip>
  );
}
