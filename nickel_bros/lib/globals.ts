import { PageSectionData, blankSection } from "./sections";

/**
 * The header and footer, which belong to the site rather than to one page.
 *
 * They are stored as pages with `pageType: "global"` so they go through the
 * same editor, the same draft/publish cycle and the same history as anything
 * else. A separate model would have meant a second of everything.
 */

/**
 * Where Contact Us goes, in one place.
 *
 * Discuss Your Project is the page the company answers on: the form,
 * the four numbers and the address. The header button points here, the
 * Contact Us link in both headers and in the footer points here, and
 * so does every /contact-us written into a page's own buttons — see
 * hrefOf in SectionRenderer.
 */
export const CONTACT = "/industrial/discuss-your-project";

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
 * What a global holds before anyone has edited it.
 *
 * This is the site as the design hands it over, word for word, because the
 * client signed off on that wording. An admin opening the header for the
 * first time should see the site they already have, not an empty form to
 * rebuild it from memory — and every line here is theirs to change.
 */
export function defaultGlobal(kind: GlobalKind): PageSectionData {
  const section = blankSection(kind.sectionType, 0);

  if (kind.sectionType === "footer") {
    section.data = {
      ...section.data,
      tagline:
        "Structural moving, heavy lifting and transportation since 1956.",
      phone: "1-866-920-BROS (2767)",
      email: "enquiries@nickelbros.com",
      columns: [
        {
          title: "Industrial",
          links: [
            { label: "Heavy Lift & Installation", href: "/industrial/heavy-lift-and-installation" },
            { label: "Heavy Transport", href: "/industrial/heavy-transport" },
            { label: "Marine Transport", href: "/industrial/marine-transport" },
            { label: "Project Cargo", href: "/industrial/project-cargo" },
            { label: "Consulting", href: "/industrial/consulting" },
            { label: "Case Studies", href: "/industrial/case-studies" },
            { label: "Capabilities", href: "/industrial/capabilities" },
          ],
        },
        {
          title: "Residential",
          links: [
            { label: "Homes for Sale", href: "/residential/home-listing" },
            { label: "Why Upcycled Homes", href: "/residential/why-upcycled-homes" },
            { label: "FAQ", href: "/residential/faq" },
            { label: "House Moving", href: "/residential/house-moving" },
            { label: "House Lifting/Raising", href: "/residential/house-lifting-raising" },
            { label: "Heritage Building Relocation", href: "/residential/heritage-building-relocation" },
            { label: "Consulting & Engineering", href: "/residential/consulting-and-engineering" },
            { label: "Moving Legacies", href: "/residential/moving-legacies" },
            { label: "Get Expert Advice", href: "/residential/get-expert-advice" },
          ],
        },
        {
          title: "Company",
          links: [
            { label: "About Us", href: "/about-us" },
            { label: "Careers", href: "/careers" },
            { label: "Contact Us", href: CONTACT },
            { label: "FAQ", href: "/faq" },
            { label: "News", href: "/news" },
          ],
        },
      ],
      offices: [
        {
          name: "Nickel Bros, Greater Vancouver",
          address: "13035 Lilley Drive, Maple Ridge,\nBC, V2W 0G6",
          phone: "1-866-813-9430",
          serving: "Serving Western Canada",
        },
        {
          name: "Nickel Bros, Vancouver Island",
          address: "1990 Balsam Road, Nanaimo,\nBC, V9X 1T5",
          phone: "1-866-320-2268",
          serving: "Also serving all surrounding islands",
        },
        {
          name: "Nickel Bros, Washington",
          address: "10405 19th Ave SE, Everett, WA 98208",
          phone: "1-866-920-BROS (2767)",
          serving:
            "Also serving Friday Harbor, San Juan Island, and surrounding islands",
        },
      ],
      social: [
        { network: "Instagram", href: "https://www.instagram.com/nickelbros/" },
        { network: "Facebook", href: "https://www.facebook.com/NickelBros/" },
        { network: "LinkedIn", href: "https://www.linkedin.com/company/nickel-bros/" },
        { network: "YouTube", href: "https://www.youtube.com/user/NickelBros" },
      ],
      legal: "© Nickel Bros. All rights reserved.",
    };
    return section;
  }

  const residential = kind.id === "header-residential";
  section.data = {
    ...section.data,
    logo: { url: "/seed/brand/logo.png", alt: "Nickel Bros" },
    logoLight: { url: "/seed/brand/logo-light.png", alt: "Nickel Bros" },
    /* The two sides say different things about themselves in the band:
       the drawing writes one over the industrial home page and the
       other above the listings. */
    tagline: "Structural moving since 1956",
    /*
     * The two sides carry different menus because they are selling to
     * different people: one is choosing a contractor for a port, the
     * other is choosing a house.
     */
    menu: residential
      ? [
          {
            label: "Find Your Home",
            kind: "dropdown",
            links: [
              { label: "Home Listing", href: "/residential/home-listing" },
              { label: "Why Upcycled Homes", href: "/residential/why-upcycled-homes" },
              { label: "FAQ", href: "/residential/faq" },
            ],
          },
          {
            label: "What We Do",
            kind: "dropdown",
            links: [
              { label: "House Moving", href: "/residential/house-moving" },
              { label: "House Lifting/Raising", href: "/residential/house-lifting-raising" },
              { label: "Heritage Building Relocation", href: "/residential/heritage-building-relocation" },
              { label: "Consulting & Engineering", href: "/residential/consulting-and-engineering" },
            ],
          },
          { label: "Moving Legacies", kind: "link", href: "/residential/moving-legacies" },
          {
            label: "Developer",
            kind: "dropdown",
            links: [
              { label: "Developer Resources", href: "/residential/developer-resources" },
              { label: "Winners", href: "/residential/winners" },
            ],
          },
        ]
      : [
          {
            label: "Services",
            kind: "dropdown",
            links: [
              { label: "Marine Transport", href: "/industrial/marine-transport" },
              { label: "Heavy Transport", href: "/industrial/heavy-transport" },
              { label: "Heavy Lift & Installation", href: "/industrial/heavy-lift-and-installation" },
              { label: "Logistic Management", href: "/industrial/logistic-management" },
            ],
          },
          {
            label: "Our Work",
            kind: "dropdown",
            links: [
              { label: "Featured Projects", href: "/industrial/featured-projects" },
              { label: "Portfolio", href: "/industrial/portfolio" },
            ],
          },
          {
            label: "Resources",
            kind: "dropdown",
            links: [
              { label: "Capability", href: "/industrial/capabilities" },
              { label: "Health And Safety", href: "/industrial/health-and-safety" },
              { label: "FAQ", href: "/industrial/faq" },
            ],
          },
          { label: "Partnerships", kind: "link", href: "/industrial/partnerships" },
        ],
    /*
     * The company's own row, which the drawing keeps above the
     * navigation rather than beside it: who we are, what is new, how to
     * reach us. On a page that opens with a photograph it joins the one
     * row written over it; on a page that opens with content it is the
     * first of the band's two rows.
     */
    topLinks: residential
      ? [
          { label: "About Us", href: "/about-us", kind: "link" },
          { label: "Impact", href: "/impact", kind: "dropdown" },
          { label: "Contact Us", href: CONTACT, kind: "link" },
        ]
      : [
      {
        label: "About Us",
        kind: "dropdown",
        links: [
          { label: "Our Story", href: "/about-us" },
          { label: "Careers", href: "/careers" },
        ],
      },
      { label: "News", kind: "link", href: "/news" },
      { label: "Contact Us", kind: "link", href: CONTACT },
      ],
    /* Which half of the business this header belongs to. The switch
       fills that half, so somebody can see where they are standing
       rather than only where they can go. */
    side: residential ? "residential" : "industrial",
    switchIndustrial: "Industrial",
    switchResidential: "Residential",
    /*
     * The switch has to land somewhere real.
     *
     * Each side has a front page of its own now, at the side's own
     * address, which is where the switch belongs: / stays the company
     * home that everybody arrives on, and pressing Industrial is how
     * somebody says which half of the business they came for.
     *
     * Residential pointed at the homes for sale for as long as its
     * front page was only a template. The switch asks which half of
     * the business you came for; which page of that half you want is
     * the next question, and the front page is where it gets asked.
     */
    switchIndustrialHref: "/industrial",
    switchResidentialHref: "/residential",
    /*
     * Both headers carry a button at the right of the second row, each
     * asking for the thing its side of the business sells: a look at
     * the homes for sale, or a conversation about a lift.
     */
    ctaLabel: residential ? "Get Expert Advice" : "Discuss Your Project",
    ctaAction: {
      mode: "page",
      href: residential ? "/residential/get-expert-advice" : CONTACT,
    },
  };
  return section;
}
