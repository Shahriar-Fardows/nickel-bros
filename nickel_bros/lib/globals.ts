import { PageSectionData, blankSection } from "./sections";

/**
 * The header and footer, which belong to the site rather than to one page.
 *
 * They are stored as pages with `pageType: "global"` so they go through the
 * same editor, the same draft/publish cycle and the same history as anything
 * else. A separate model would have meant a second of everything.
 */

export interface GlobalKind {
  /** Used as the editor's route id: /dashboard/website-pages/header-industrial */
  id: string;
  /** The stored page path, which is also how it is looked up. */
  path: string;
  /** Panel heading. */
  label: string;
  /** Line under the heading. */
  scopeNote: string;
  /** The blue banner, which says exactly how far an edit reaches. */
  banner: string;
  /** Which section type the editor builds it from. */
  sectionType: "header" | "footer";
  /** Breadcrumb above the title. */
  surfaceLabel: string;
}

export const GLOBALS: GlobalKind[] = [
  {
    id: "header-industrial",
    path: "/_globals/header-industrial",
    label: "Header",
    scopeNote: "Shared by every page",
    banner:
      "Changes here update the header on every industrial page as soon as you publish.",
    sectionType: "header",
    surfaceLabel: "Industrial Web Pages",
  },
  {
    id: "header-residential",
    path: "/_globals/header-residential",
    label: "Residential Header",
    scopeNote: "Shared by every Residential page",
    banner:
      "Changes here update the header on every Residential page. Industrial and Main pages use the Industrial header.",
    sectionType: "header",
    surfaceLabel: "Residential Web Pages",
  },
  {
    id: "footer",
    path: "/_globals/footer",
    label: "Footer",
    scopeNote: "Shared by every page",
    banner:
      "Changes here update the footer on every page as soon as you publish.",
    sectionType: "footer",
    surfaceLabel: "Industrial Web Pages",
  },
];

export const globalKind = (id: string): GlobalKind | undefined =>
  GLOBALS.find((g) => g.id === id);

/** The two headers, for the switch inside the header editor. */
export const HEADER_VARIANTS = GLOBALS.filter(
  (g) => g.sectionType === "header"
);

/**
 * What a brand-new global starts as.
 *
 * Real wording rather than blanks: an admin opening the header for the first
 * time should see the site they already have, not an empty form to rebuild it
 * from memory.
 */
export function defaultGlobal(kind: GlobalKind): PageSectionData {
  const section = blankSection(kind.sectionType, 0);

  if (kind.sectionType === "footer") {
    section.data = {
      ...section.data,
      tagline: "Structural moving, heavy lifting and transportation since 1956.",
      phone: "1-866-920-BROS (2767)",
      email: "enquiries@nickelbros.com",
      columns: [],
      offices: [],
      social: [],
      legal: "© Nickel Bros. All rights reserved.",
    };
    return section;
  }

  const residential = kind.id === "header-residential";
  section.data = {
    ...section.data,
    tagline: "STRUCTURAL MOVING SINCE 1956",
    menu: [],
    topLinks: [],
    switchIndustrial: "Industrial",
    switchIndustrialHref: "/industrial",
    switchResidential: "Residential",
    switchResidentialHref: "/residential",
    ctaLabel: residential ? "Get Expert Advice" : "Discuss Your Project",
    ctaAction: {
      mode: "page",
      href: residential
        ? "/residential/get-expert-advice"
        : "/discuss-your-project",
    },
  };
  return section;
}
