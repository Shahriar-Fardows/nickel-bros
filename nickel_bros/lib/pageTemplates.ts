import { PageSectionData, sampleSection } from "./sections";
import { PageType } from "./types";

/**
 * What a new page can start from.
 *
 * A page is almost never one of a kind — a new service page is the fifth
 * service page, and the admin's real question is "like which one?". So the
 * first thing the new-page flow asks is not a name but a starting point,
 * and the answer is a list of slots the section library already provides.
 *
 * Templates are assembled from `SECTION_LIBRARY`, never from their own
 * markup: a section that changes shape changes here too, and a template
 * cannot drift into offering something the editor cannot edit.
 */

export interface TemplateSlot {
  /** A section type from the library. */
  type: string;
  /**
   * What this slot becomes on the residential side of the site. The two
   * halves list different things — projects and homes for sale — so the
   * same slot in the same template is a different section on each.
   */
  residential?: { type: string; name: string };
  /**
   * What this slot is called on the page. The library's own label says what
   * a section *is* ("Logo strip"); this says what it is *for* on this page
   * ("Trusted By"), which is what the admin is looking for in the tree.
   */
  name: string;
}

export interface PageTemplateDef {
  id: string;
  label: string;
  /** One line under the tile: what the page is for, not how it is built. */
  description: string;
  /** The slots, in page order. */
  slots: TemplateSlot[];
  /** How the finished page gets its content. */
  pageType: PageType;
  /** Which part of the site this template suits; `null` means all three. */
  surfaces: ("main" | "industrial" | "residential")[] | null;
}

export const PAGE_TEMPLATES: PageTemplateDef[] = [
  {
    id: "service",
    label: "Service page",
    description:
      "What a crew does, who trusts them, what it has moved, and how to start.",
    pageType: "content",
    surfaces: null,
    slots: [
      { type: "hero", name: "Hero" },
      { type: "logo_strip", name: "Trusted By" },
      { type: "bullet_list", name: "What We Do" },
      { type: "stats_band", name: "Recent Work" },
      { type: "case_studies", name: "Featured Projects" },
      { type: "service_links", name: "Plan The Whole Move" },
      { type: "cta_banner", name: "Get Started CTA" },
    ],
  },
  {
    id: "resource",
    label: "Resource page",
    description:
      "A download — capability statement, spec sheet — with what is inside it.",
    pageType: "content",
    surfaces: null,
    slots: [
      { type: "hero", name: "Hero" },
      { type: "feature_grid", name: "What It Covers" },
      { type: "cta_banner", name: "Get Started CTA" },
    ],
  },
  {
    id: "form",
    label: "Form page",
    description:
      "Collects enquiries: the form itself, who to call instead, and where.",
    pageType: "form",
    surfaces: null,
    slots: [
      { type: "contact_form", name: "Contact form" },
      { type: "feature_grid", name: "Phone & offices" },
      { type: "cta_banner", name: "Email banner" },
    ],
  },
  {
    id: "collection",
    label: "Collection page",
    description:
      "Lists every project or home for sale, with the filters to find one.",
    pageType: "collection",
    surfaces: null,
    slots: [
      { type: "hero", name: "Hero" },
      {
        type: "project_grid",
        name: "Project grid",
        residential: { type: "listings_search", name: "Listings search & map" },
      },
      { type: "cta_banner", name: "Get Started CTA" },
    ],
  },
];

/** A template's slots as they land on one half of the site. */
export const templateSlots = (
  template: PageTemplateDef,
  surface: "main" | "industrial" | "residential"
): TemplateSlot[] =>
  template.slots.map((slot) =>
    surface === "residential" && slot.residential
      ? { ...slot, ...slot.residential }
      : slot
  );

export const pageTemplate = (id: string) =>
  PAGE_TEMPLATES.find((t) => t.id === id);

/**
 * The sections a template starts a page with.
 *
 * Each arrives holding the library's sample copy and flagged `sample`, so
 * the preview shows a page shaped like the finished thing while the editor
 * can still tell which slots nobody has touched. The hero's eyebrow is the
 * one thing seeded from the page itself — it is the page's own name, and no
 * template could have guessed it.
 */
export function templateSections(
  templateId: string,
  pageTitle: string,
  surface: "main" | "industrial" | "residential" = "main"
): PageSectionData[] {
  const template = pageTemplate(templateId);
  if (!template) return [];

  return template.slots.map((raw, index) => {
    const slot =
      surface === "residential" && raw.residential
        ? { ...raw, ...raw.residential }
        : raw;
    const section = sampleSection(slot.type, index);
    section.name = slot.name;
    section.sample = true;
    if (slot.type === "hero" && pageTitle.trim()) {
      section.data = { ...section.data, eyebrow: pageTitle.trim().toUpperCase() };
    }
    return section;
  });
}

/** A section's name on the page, falling back to the library's label. */
export const sectionName = (
  section: { name?: string },
  label?: string,
  type?: string
) => section.name?.trim() || label || type || "Section";
