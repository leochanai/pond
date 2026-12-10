import { Button } from "@pond/ui";
import { downloadDialog } from "@/features/downloads/state/download-dialog";
import { Intro } from "@/shared/components/intro";
import { useTranslate } from "@/shared/lib/i18n";
import { FEATURES, INTRO } from "./content";
import { DownloadsPreview } from "./preview";

export function DownloadsIntro() {
  const t = useTranslate();
  return (
    <Intro.Page>
      <Intro.Hero>
        <Intro.Copy>
          <Intro.Title>{t(INTRO.title)}</Intro.Title>
          <Intro.Description>{t(INTRO.description)}</Intro.Description>
          <Intro.Actions>
            <Button
              variant="primary"
              size="sm"
              onClick={() => downloadDialog.open()}
            >
              {t("Download Video or Audio")}
            </Button>
          </Intro.Actions>
        </Intro.Copy>
        <DownloadsPreview />
      </Intro.Hero>
      <Intro.Features>
        {FEATURES.map(({ title, description, Icon }) => (
          <Intro.Feature key={title} icon={<Icon />} title={t(title)}>
            {t(description)}
          </Intro.Feature>
        ))}
      </Intro.Features>
    </Intro.Page>
  );
}
