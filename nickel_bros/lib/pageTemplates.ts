import { PageSectionData, sampleSection } from "./sections";
import { RESIDENTIAL_HOME } from "./residentialHome";
import { INDUSTRIAL_HOME } from "./industrialHome";
import { ABOUT_SLOTS } from "./aboutPage";
import { HOUSE_MOVING_SLOTS } from "./pageContent/houseMoving";
import { HOUSE_LIFTING_SLOTS } from "./pageContent/houseLifting";
import { CONSULTING_ENGINEERING_SLOTS } from "./pageContent/consultingEngineering";
import { FAQS_SLOTS } from "./pageContent/faqs";
import { EXPERT_ADVICE_SLOTS } from "./pageContent/expertAdvice";
import { WINNERS_SLOTS } from "./pageContent/winners";
import { DEVELOPER_RESOURCES_SLOTS } from "./pageContent/developerResources";
import { PURCHASE_OFFER_SLOTS } from "./pageContent/purchaseOffer";
import { WHY_UPCYCLED_SLOTS } from "./pageContent/whyUpcycled";
import { MOVING_LEGACIES_SLOTS } from "./pageContent/movingLegacies";
import { PROJECT_PAGE_SLOTS } from "./pageContent/projectPage";
import { HERITAGE_BUILDING_SLOTS } from "./pageContent/heritageBuilding";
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
  /**
   * This slot's own content, laid over the sample. It wins over the
   * template's per-type `content`, so a page that uses one section type
   * several times — headings, split panels — can say what each one holds.
   */
  data?: Record<string, unknown>;
}

export interface PageTemplateDef {
  id: string;
  label: string;
  /** One line under the tile: what the page is for, not how it is built. */
  description: string;
  /** The slots, in page order. */
  slots: TemplateSlot[];
  /**
   * The value stored on the page when it differs from `id`. The server
   * accepts a fixed set of template names, and a starting point that is only
   * a pre-filled landing page belongs under "landing".
   */
  stored?: string;
  /** Stock copy and photographs laid over each slot's sample, by type. */
  content?: Record<string, Record<string, unknown>>;
  /** How the finished page gets its content. */
  pageType: PageType;
  /** Which part of the site this template suits; `null` means all three. */
  surfaces: ("main" | "industrial" | "residential")[] | null;
  /**
   * This template is a side's front page, so it takes the side's own
   * address — /industrial rather than /industrial/something. Only one
   * page per side can be it, and the new-page dialog says so when the
   * side already has one.
   */
  landing?: boolean;
}

export const PAGE_TEMPLATES: PageTemplateDef[] = [
  {
    id: "about",
    label: "About us",
    description:
      "Who the company is: its story, timeline, two divisions, impact and values.",
    pageType: "content",
    surfaces: ["main"],
    stored: "landing",
    slots: ABOUT_SLOTS,
  },
  {
    id: "residential_home",
    label: "Residential home",
    description:
      "The residential front page: homes on the move, for sale, and the stories behind them.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    landing: true,
    content: RESIDENTIAL_HOME,
    slots: [
      { type: "hero_gateway", name: "Hero" },
      { type: "logo_strip", name: "Trusted By" },
      { type: "news_rail", name: "In The News" },
      { type: "homes_finder", name: "Available Homes" },
      { type: "service_cards", name: "What We Do" },
      { type: "split_cta", name: "Why Recycled Homes" },
      { type: "legacy_carousel", name: "Moving Legacies" },
      { type: "testimonials", name: "Client Voice" },
      { type: "photo_row", name: "Photographs" },
      { type: "cta_banner", name: "Get Started CTA" },
    ],
  },
  {
    id: "residential_listings",
    label: "Homes for sale (search & map)",
    description:
      "The listings page as designed: the search bar, the results beside the map, and nothing else.",
    pageType: "collection",
    surfaces: ["residential"],
    stored: "landing",
    slots: [{ type: "listings_search", name: "Listings search & map" }],
  },
  {
    id: "house_moving",
    label: "House moving",
    description:
      "Why people move a house, how buying one to move works, a project told in figures, and what to send us.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: HOUSE_MOVING_SLOTS,
  },
  {
    id: "house_lifting",
    label: "House lifting / raising",
    description:
      "Why raise a home, what it makes room for, the Madison Park story, and a closing call to talk.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: HOUSE_LIFTING_SLOTS,
  },
  {
    id: "heritage_building",
    label: "Heritage building relocation",
    description:
      "The historic buildings we relocate, who we work with, a recent relocation told in a line and a pair of photographs.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: HERITAGE_BUILDING_SLOTS,
  },
  {
    id: "consulting_engineering",
    label: "Consulting & engineering",
    description:
      "What the engineering team offers, how early planning saves money, and a pointer to the industrial division.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: CONSULTING_ENGINEERING_SLOTS,
  },
  {
    id: "residential_faqs",
    label: "Residential FAQs",
    description:
      "A short opening, the questions buyers ask most, and a closing panel inviting the next question.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: FAQS_SLOTS,
  },
  {
    id: "get_expert_advice",
    label: "Get Expert Advice",
    description:
      "The enquiry form on cream, then every way to ring or write the team beside a photograph.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: EXPERT_ADVICE_SLOTS,
  },
  {
    id: "residential_winners",
    label: "Winners",
    description:
      "The developers who made relocation part of their plans, then a panel for municipalities, communities and First Nations, and a closing invitation.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: WINNERS_SLOTS,
  },
  {
    id: "developer_resources",
    label: "Developer resources",
    description:
      "Why a developer would consider relocation, the costs to compare, whether a building can move, how Nickel Bros helps and what to send first.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: DEVELOPER_RESOURCES_SLOTS,
  },
  {
    id: "purchase_offer",
    label: "Purchase offer form",
    description:
      "The offer to purchase a relocated building: the purchaser, the building, the conditions for each side and the signatures, sent to the inbox as one lead.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: PURCHASE_OFFER_SLOTS,
  },
  {
    id: "why_upcycled",
    label: "Why upcycled homes",
    description:
      "The three steps to a home, why houses should not be thrown away, what the budget covers and what makes an upcycled home worth having.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: WHY_UPCYCLED_SLOTS,
  },
  {
    id: "moving_legacies",
    label: "Moving legacies",
    description:
      "A page title, a featured move, the grid of every move with its filters, and a closing invitation.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: MOVING_LEGACIES_SLOTS,
  },
  {
    id: "residential_project",
    label: "Residential project",
    description:
      "One move told from start to finish: the film, the house, the route, the outcome and more homes we have moved.",
    pageType: "content",
    surfaces: ["residential"],
    stored: "landing",
    slots: PROJECT_PAGE_SLOTS,
  },
  {
    id: "industrial_home",
    label: "Industrial home",
    description:
      "The industrial front page: what the crews lift and move, what covers it, and how far it travels.",
    pageType: "content",
    surfaces: ["industrial"],
    stored: "landing",
    landing: true,
    content: INDUSTRIAL_HOME,
    slots: [
      { type: "hero_gateway", name: "Hero" },
      { type: "logo_strip", name: "Trusted By" },
      { type: "split_cta", name: "Portfolio" },
      { type: "service_cards", name: "What We Do" },
      { type: "text_image", name: "Insurance" },
      { type: "tag_list", name: "Coverage Types" },
      { type: "map_coverage", name: "Where We Work" },
      { type: "case_studies", name: "Featured Projects" },
      { type: "testimonials", name: "Client Voice" },
      { type: "photo_row", name: "Photographs" },
      { type: "contact_form", name: "Talk To Our Team" },
    ],
  },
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
    const stock = slot.data ?? template.content?.[slot.type];
    if (stock) section.data = { ...section.data, ...structuredClone(stock) };
    /* A page that arrives finished is not a sample to be filled in. */
    section.sample = !stock;
    if (slot.type === "hero" && pageTitle.trim() && !stock) {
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
