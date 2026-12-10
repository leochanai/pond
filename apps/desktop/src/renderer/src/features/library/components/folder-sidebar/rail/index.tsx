import {
  IconCanvas,
  IconImageSparkle,
  IconInbox,
  IconLibrary,
  IconMap,
  IconNodes3,
  IconTag,
  IconWindowDownload,
} from "@pond/icons";
import { ToggleGroup, Tooltip } from "@pond/ui";
import { FISH_COLORS, FISH_SPECIES } from "@shared/fish-contracts";
import { QueueSummarySchema } from "@shared/queue-contracts";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { FishMark, useFishList } from "@/features/fish";
import { WorkspaceMenu } from "@/features/library/components/workspace-menu";
import { useSidebarCounts } from "@/features/library/hooks/use-sidebar-counts";
import { useInboxSignal } from "@/features/notifications";
import { UpdateButton } from "@/features/settings";
import { useTranslate } from "@/shared/lib/i18n";
import { preloadWhenIdle } from "@/shared/lib/lazy-with-preload";
import { openExplore } from "@/shared/lib/open-explore";
import { openPlayground } from "@/shared/lib/open-playground";
import type { ShortcutId } from "@/shared/lib/shortcuts";
import { usePrefs } from "@/shared/state/prefs";
import { preloadLibraryNav, selectLibraryNav } from "../navigation";
import { HelpMenu } from "./help-menu";
import { Item } from "./item";
import { WhatsNewButton } from "./whats-new-button";
import styles from "./styles.module.css";

export type RailSection = "library" | "fish" | "canvases";
export type RailPage = "inbox" | "tags" | "sources" | "downloads";
/** Explore and Playground are pages of their own, not sections with a panel, and the rail always shows them. */
export type RailItem = RailSection | RailPage | "explore" | "playground";

const SECTIONS: Array<RailSection> = ["fish", "library", "canvases"];
const PAGES: Array<RailPage> = ["inbox", "tags", "sources", "downloads"];

const LABELS = {
  library: "Library",
  fish: "Fish",
  canvases: "Canvases",
  explore: "Explore",
  playground: "Playground",
  inbox: "Inbox",
  tags: "Tags",
  sources: "Sources",
  downloads: "Downloads",
} satisfies Record<RailItem, string>;

const SHORTCUTS = new Map<RailItem, ShortcutId>([
  ["library", "nav.library"],
  ["fish", "nav.fish"],
  ["canvases", "nav.canvases"],
  ["inbox", "nav.inbox"],
  ["sources", "nav.sources"],
  ["downloads", "nav.downloads"],
]);

export function isRailPage(kind: string): kind is RailPage {
  return PAGES.some((page) => page === kind);
}

interface RailProps {
  value: RailItem | null;
  sections: ReadonlyArray<RailSection>;
  onSectionChange: (section: RailSection) => void;
}

function LeadFish({ active }: { active: boolean }) {
  const lead = useFishList()[0];
  return (
    <FishMark
      className={active ? undefined : styles["fish-muted"]}
      color={lead?.color ?? FISH_COLORS[0]}
      species={lead?.species ?? FISH_SPECIES[0]}
    />
  );
}

function icon(item: RailItem, active: boolean): ReactNode {
  switch (item) {
    case "library":
      return <IconLibrary />;
    case "fish":
      return <LeadFish active={active} />;
    case "canvases":
      return <IconCanvas />;
    case "explore":
      return <IconMap />;
    case "playground":
      return <IconImageSparkle />;
    case "inbox":
      return <IconInbox />;
    case "tags":
      return <IconTag />;
    case "sources":
      return <IconNodes3 />;
    case "downloads":
      return <IconWindowDownload />;
  }
}

export function Rail({ value, sections, onSectionChange }: RailProps) {
  const t = useTranslate();
  const [sidebar] = usePrefs("sidebar");
  const counts = useSidebarCounts();
  const inbox = useInboxSignal();
  const queueSummary = useQuery({
    queryKey: ["queue.summary"],
    queryFn: async () =>
      QueueSummarySchema.parse(await window.pond.query("queue.summary", {})),
    refetchInterval: 2000,
    enabled: sidebar.destinations.downloads,
  });
  const badges = new Map<RailPage, number | undefined>([
    ["inbox", counts.inbox + inbox.priority],
    ["downloads", queueSummary.data?.actionable],
  ]);
  const dots = new Map<RailPage, "live" | "negative" | undefined>([
    [
      "inbox",
      inbox.attention ? "negative" : inbox.working ? "live" : undefined,
    ],
  ]);
  useEffect(
    () =>
      preloadWhenIdle(
        ...PAGES.map((kind) => () => preloadLibraryNav({ kind })),
      ),
    [],
  );

  function page(kind: RailPage) {
    return (
      <Item
        key={kind}
        value={kind}
        label={t(LABELS[kind])}
        icon={icon(kind, value === kind)}
        shortcut={SHORTCUTS.get(kind)}
        count={badges.get(kind)}
        dot={dots.get(kind)}
        current={value === kind}
        onSelect={() => selectLibraryNav({ kind })}
      />
    );
  }

  return (
    <nav className={styles.rail} aria-label={t("Sidebar Sections")}>
      <Tooltip.Group>
        <WorkspaceMenu />
        <hr className={styles.divider} />
        <ToggleGroup
          className={styles.items}
          variant="rail"
          orientation="vertical"
          aria-label={t("Section")}
          value={value ? [value] : []}
        >
          {SECTIONS.flatMap((section) =>
            sections.includes(section)
              ? [
                  <Item
                    key={section}
                    value={section}
                    label={t(LABELS[section])}
                    icon={icon(section, value === section)}
                    shortcut={SHORTCUTS.get(section)}
                    onSelect={() => onSectionChange(section)}
                  />,
                ]
              : [],
          )}
          <Item
            value="explore"
            label={t(LABELS.explore)}
            icon={icon("explore", value === "explore")}
            current={value === "explore"}
            onSelect={() => openExplore()}
          />
          <Item
            value="playground"
            label={t(LABELS.playground)}
            icon={icon("playground", value === "playground")}
            current={value === "playground"}
            onSelect={() => openPlayground()}
          />
          {PAGES.flatMap((kind) =>
            sidebar.destinations[kind] ? [page(kind)] : [],
          )}
          <span className={styles.spacer} aria-hidden />
          <UpdateButton />
          <WhatsNewButton />
        </ToggleGroup>
        <HelpMenu />
      </Tooltip.Group>
    </nav>
  );
}
