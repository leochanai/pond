import { IconImageSparkle } from "@pond/icons";
import { Tooltip, cn } from "@pond/ui";
import type { PlaygroundProvider } from "@shared/playground-contracts";
import {
  PLAYGROUND_PROVIDER_LABELS,
  playgroundModel,
} from "@shared/playground-contracts";
import { ProviderLogo } from "@/features/settings";
import { useTranslate } from "@/shared/lib/i18n";
import styles from "./styles.module.css";

/** The provider's logo; Dreamina has none, so it gets an image mark on a dark square. */
export function ModelLogo({
  provider,
  size = 20,
}: {
  provider: PlaygroundProvider;
  size?: number;
}) {
  if (provider === "dreamina") {
    return (
      <span className={styles.tile} style={{ width: size, height: size }}>
        <IconImageSparkle size={Math.round(size * 0.7)} />
      </span>
    );
  }
  return <ProviderLogo provider={provider} size={size} />;
}

/** Which model made an image: its logo and short name, with the full name on hover. */
export function ModelBadge({
  provider,
  model,
  className,
}: {
  provider: PlaygroundProvider;
  model: string;
  className?: string;
}) {
  const t = useTranslate();
  const known = playgroundModel(provider, model);
  const full = `${t(PLAYGROUND_PROVIDER_LABELS[provider])} · ${known?.label ?? model}`;
  return (
    <Tooltip label={full}>
      <span className={cn(styles.badge, className)}>
        <ModelLogo provider={provider} size={14} />
        <span className={styles.name}>{known?.short ?? model}</span>
      </span>
    </Tooltip>
  );
}
