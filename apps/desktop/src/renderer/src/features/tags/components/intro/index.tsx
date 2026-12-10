import { Button } from "@pond/ui";
import { Intro } from "@/shared/components/intro";
import { useTranslate } from "@/shared/lib/i18n";
import { FEATURES, INTRO } from "./content";
import { TagsPreview } from "./preview";

export function TagsIntro({ onCreate }: { onCreate: () => void }) {
  const t = useTranslate();
  return (
    <Intro.Page>
      <Intro.Hero>
        <Intro.Copy>
          <Intro.Title>{t(INTRO.title)}</Intro.Title>
          <Intro.Description>{t(INTRO.description)}</Intro.Description>
          <Intro.Actions>
            <Button variant="primary" size="sm" onClick={onCreate}>
              {t("New Tag")}
            </Button>
          </Intro.Actions>
        </Intro.Copy>
        <TagsPreview />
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
