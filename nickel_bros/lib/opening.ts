import { PageSectionData } from "./sections";

/** Sections that can open a page by filling the screen. */
const HEROES = new Set(["hero_gateway", "hero"]);

/** Sections small enough to share that screen with the hero. */
const COMPANIONS = new Set(["logo_strip"]);

/**
 * How many leading sections belong to the opening screen.
 *
 * The design gives the first screenful to the hero and the row of
 * client logos beneath it: 820 and 127 of a 947-tall frame. Together
 * they are everything you see before scrolling, so they are laid out
 * together rather than one after the other and hoping.
 *
 * Returns 0 when the page does not open with a hero — a page of plain
 * sections has no opening screen to make, and forcing one would just
 * push its first paragraph below the fold.
 */
export function openingLength(sections: PageSectionData[]): number {
  const visible = sections.filter((section) => !section.hidden);
  if (!visible.length || !HEROES.has(visible[0].type)) return 0;
  /* A banner is a page's own opening, not a screen to fill. */
  if (isBanner(visible[0])) return 0;
  return visible.length > 1 && COMPANIONS.has(visible[1].type) ? 2 : 1;
}

const isBanner = (section: PageSectionData) =>
  section.data?.size === "banner" ||
  section.data?.size === "service" ||
  section.data?.size === "service_short" ||
  section.data?.size === "project" ||
  section.data?.size === "tall" ||
  section.data?.size === "resource" ||
  section.data?.size === "statement" ||
  section.data?.size === "statement_wide";

/**
 * Whether the page opens on a photograph the header is written over.
 *
 * A banner hero does not fill the screen, so it is not an opening screen,
 * but the drawing still lays the navigation on its photograph rather than
 * standing it on a bar above.
 */
export function headerOverHero(sections: PageSectionData[]): boolean {
  const first = sections.find((section) => !section.hidden);
  return Boolean(first && HEROES.has(first.type));
}
