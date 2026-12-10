import {
  IconAlbum2,
  IconCanvas,
  IconLayers,
  IconNodes3,
  IconNut,
} from "@pond/icons";
import type { IconComponent } from "@pond/icons/types";
import { SETTINGS_SECTIONS } from "@pond/schema";
import type { Folder } from "@pond/schema/db";
import { createTranslator } from "@shared/i18n";
import type { Translate } from "@shared/i18n";
import { pathForLibraryNav } from "@/shared/lib/library-nav";
import type { LibraryNav } from "@/shared/lib/library-nav";
import type { RouteMeta } from "@/shared/lib/route-meta";

export interface Breadcrumb {
  label: string;
  path: string;
  icon?: IconComponent;
  nav?: LibraryNav;
}

export interface BreadcrumbLabels {
  save?: string;
  canvas?: string;
  fish?: string;
  source?: string;
  post?: string;
}

interface BreadcrumbInput {
  meta: Pick<RouteMeta, "routeId" | "nav" | "crumb" | "params" | "surface">;
  pathname: string;
  folders: ReadonlyArray<Pick<Folder, "id" | "name" | "parentId">>;
  /** Set while a Save is open over the route. */
  saveOpen?: boolean;
  labels?: BreadcrumbLabels;
  searchResultCount?: number;
  /** Translates the fixed labels in this file; folder and tag names are user data and stay as written. */
  t?: Translate;
}

const englishTranslate: Translate = createTranslator("en");

const SETTINGS_BY_PATH = new Map(
  SETTINGS_SECTIONS.map((section) => [section.path, section]),
);
const SETTINGS_BY_ID = new Map(
  SETTINGS_SECTIONS.map((section) => [section.id, section]),
);

function settingsCrumbs(
  section: string | undefined,
  t: Translate,
): Array<Breadcrumb> {
  const crumbs: Array<Breadcrumb> = [
    { label: t("Settings"), path: "/settings", icon: IconNut },
  ];
  if (!section) return crumbs;
  const entry = SETTINGS_BY_PATH.get(section);
  const parent = entry?.parent ? SETTINGS_BY_ID.get(entry.parent) : null;
  if (parent) {
    crumbs.push({ label: t(parent.label), path: `/settings/${parent.path}` });
  }
  crumbs.push({
    label: t(entry?.label ?? "Settings"),
    path: `/settings/${section}`,
  });
  return crumbs;
}

function crumbFor(nav: LibraryNav, label: string): Breadcrumb {
  return { label, path: pathForLibraryNav(nav), nav };
}

interface FixedCrumbs {
  all: Breadcrumb;
  sources: Breadcrumb;
  splitPosts: Breadcrumb;
}

function fixedCrumbs(t: Translate): FixedCrumbs {
  return {
    all: {
      ...crumbFor({ kind: "all" }, t("All")),
      icon: IconAlbum2,
    },
    sources: {
      ...crumbFor({ kind: "sources" }, t("Sources")),
      icon: IconNodes3,
    },
    splitPosts: {
      ...crumbFor({ kind: "splitPosts" }, t("Split Posts")),
      icon: IconLayers,
    },
  };
}

function folderCrumbs(
  id: string,
  folders: BreadcrumbInput["folders"],
  t: Translate,
): Array<Breadcrumb> {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const ancestors: Array<Breadcrumb> = [];
  const seen = new Set<string>();
  let folder = byId.get(id);
  while (folder && !seen.has(folder.id)) {
    seen.add(folder.id);
    ancestors.unshift(crumbFor({ kind: "folder", id: folder.id }, folder.name));
    folder = folder.parentId ? byId.get(folder.parentId) : undefined;
  }
  return ancestors.length
    ? ancestors
    : [crumbFor({ kind: "folder", id }, t("Folder"))];
}

function navCrumbs(
  nav: LibraryNav,
  meta: BreadcrumbInput["meta"],
  input: BreadcrumbInput,
  t: Translate,
  fixed: FixedCrumbs,
): Array<Breadcrumb> {
  const labels = input.labels ?? {};
  switch (nav.kind) {
    case "folder":
      return [fixed.all, ...folderCrumbs(nav.id, input.folders, t)];
    case "inbox": {
      const inbox = {
        ...crumbFor({ kind: "inbox" }, t("Inbox")),
        icon: IconAlbum2,
      };
      return nav.snoozed ? [inbox, crumbFor(nav, t("Snoozed"))] : [inbox];
    }
    case "uncategorized":
      return [fixed.all, crumbFor(nav, t("Uncategorized"))];
    case "tag":
      return [fixed.all, crumbFor(nav, nav.name)];
    case "post":
      return [fixed.splitPosts, crumbFor(nav, labels.post || t("Post"))];
    default:
      return meta.crumb
        ? [
            {
              ...crumbFor(nav, t(meta.crumb.label)),
              icon: meta.crumb.icon,
            },
          ]
        : [fixed.all];
  }
}

function routeCrumbs(
  input: BreadcrumbInput,
  t: Translate,
  fixed: FixedCrumbs,
): Array<Breadcrumb> {
  const { meta, pathname, labels = {} } = input;
  const routeId = meta.routeId ?? "";
  if (routeId.startsWith("/_library/settings")) {
    return settingsCrumbs(meta.params.section, t);
  }
  if (routeId === "/_library/canvas/$id") {
    return [
      {
        label: labels.canvas || t("Canvas"),
        path: pathname,
        icon: IconCanvas,
      },
    ];
  }
  if (routeId === "/_library/fish/$fishId") {
    return [{ label: labels.fish || t("Fish"), path: pathname }];
  }
  if (routeId === "/_library/sources_/$kind/$id") {
    return [
      fixed.sources,
      { label: labels.source || t("Source"), path: pathname },
    ];
  }
  if (meta.nav) {
    return navCrumbs(meta.nav, meta, input, t, fixed);
  }
  if (meta.crumb) {
    return [
      { label: t(meta.crumb.label), path: pathname, icon: meta.crumb.icon },
    ];
  }
  return [fixed.all];
}

export function buildBreadcrumbs(input: BreadcrumbInput): Array<Breadcrumb> {
  const t = input.t ?? englishTranslate;
  const crumbs = routeCrumbs(input, t, fixedCrumbs(t));
  if (
    !input.saveOpen &&
    input.meta.surface === "grid" &&
    input.searchResultCount !== undefined
  ) {
    crumbs.push({
      label: t("Search results ({count})", { count: input.searchResultCount }),
      path: input.pathname,
    });
  }
  if (input.saveOpen) {
    crumbs.push({
      label: input.labels?.save || t("Save"),
      path: input.pathname,
    });
  }
  return crumbs;
}
