import { FileRef, Localized } from "./types";

/**
 * One source of truth for what a section is.
 *
 * The settings panel renders itself from these field definitions and the
 * preview reads the same values, so adding a section type means adding a
 * schema entry and a renderer — never a new settings form.
 */

export type FieldKind =
  | "text"
  | "textarea"
  | "richtext"
  | "image"
  | "file"
  | "link"
  | "slider"
  | "icon"
  | "select"
  | "toggle"
  | "page"
  | "portfolio"
  | "repeater";

/** How the Add section library groups its layouts. */
export const SECTION_CATEGORIES = [
  "Hero & banners",
  "Text & image",
  "Cards & lists",
  "Logos & proof",
  "Calls to action",
] as const;

export type SectionCategory = (typeof SECTION_CATEGORIES)[number];

export interface FieldDef {
  /** Key inside the section's `data` object. */
  name: string;
  label: string;
  kind: FieldKind;
  /**
   * Group heading in the settings panel, e.g. "Content". Optional on the
   * fields of a repeater row, which fall back to "Content" when the row is
   * opened in its own panel.
   */
  group?: string;
  placeholder?: string;
  /** Shows a live `used / max` counter and warns past the limit. */
  maxLength?: number;
  /** `slider` only. */
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  /** `select` only. `swatch` draws the colour the option stands for. */
  options?: { value: string; label: string; swatch?: string }[];
  /**
   * `repeater` only — the fields each row carries. A row field may itself be
   * a repeater: a checklist column holds a list of items.
   */
  itemFields?: FieldDef[];
  /** `repeater` only — what one row is called, e.g. "card". */
  itemNoun?: string;
  /** `repeater` only — which item field labels the row in the tree. */
  itemTitleField?: string;
  /** How many items a repeater accepts. */
  maxItems?: number;
  /** `select` only — two mutually exclusive choices, shown side by side. */
  display?: "segmented";
  /**
   * Show the heading as `3 of 3` rather than `3`. Worth it only where the
   * limit is the point, like a picker that disables the rest once it's hit.
   */
  showLimit?: boolean;
  /** Overrides the "+ Add <noun>" label, e.g. "Select projects". */
  addLabel?: string;
  /** This field's group starts closed. */
  collapsedByDefault?: boolean;
  /**
   * How a repeater's rows are opened. "inline" expands the row where it sits,
   * which suits a shallow row like a menu item; the default opens the row in
   * a panel of its own, which is the only way a row with an icon, a photo and
   * a nested list stays readable.
   */
  expand?: "inline" | "panel";
  /**
   * Only render when another field in the same section holds this value.
   * `whenUnset` says what to do before that field has ever been written,
   * which is the same as saying which option is the default.
   */
  showWhen?: { field: string; equals: string | boolean; whenUnset?: boolean };
  help?: string;
}

export interface SectionDef {
  type: string;
  /** Name shown in the tree, the preview tag and the panel header. */
  label: string;
  /** One line in the "Add section" library. */
  description: string;
  fields: FieldDef[];
  /** Where this section may be used. */
  scope: "template" | "global";
  /** Which Add-section category this layout sits under. */
  category?: SectionCategory;
  /**
   * Wireframe shown on the library tile. Drawn rather than screenshotted so
   * it stays honest when a section's layout changes.
   */
  thumb?:
    | "hero"
    | "split"
    | "cards"
    | "checklist"
    | "logos"
    | "studies"
    | "tags"
    | "cta"
    | "band"
    | "bullets"
    | "photolist"
    | "stats"
    | "links"
    | "statement"
    | "map"
    | "richtext";
}

/* ------------------------------------------------------------------ */
/* Section data shapes                                                 */
/* ------------------------------------------------------------------ */

export interface LinkValue {
  /** The design offers exactly two actions per button. */
  mode: "page" | "file";
  /** `page` mode: an internal path or external URL. */
  href?: string;
  /** `file` mode: the download the button serves. */
  file?: FileRef;
}

export interface SectionItem {
  /** A row field may hold a nested list: a column holds checklist items. */
  [key: string]: string | number | Localized | FileRef | SectionItem[] | undefined;
}

/** A section as stored on the page. */
export interface PageSectionData {
  /** Stable id so reorder and undo can track a section across moves. */
  key: string;
  type: string;
  order: number;
  /** Hidden sections stay on the page but render nowhere. */
  hidden?: boolean;
  /**
   * What this slot is called on this page — "Trusted By" rather than the
   * library's "Logo strip". Set by the template that created the page;
   * empty falls back to the library label.
   */
  name?: string;
  /**
   * Still holding the sample copy it arrived with. Cleared by the first
   * edit, so the editor can say how much of a new page is still template.
   */
  sample?: boolean;
  data: Record<string, unknown>;
}

/* ------------------------------------------------------------------ */
/* The library                                                         */
/* ------------------------------------------------------------------ */

const IMAGE_POSITION: FieldDef = {
  name: "imagePosition",
  label: "Image position",
  kind: "select",
  group: "Image",
  display: "segmented",
  options: [
    { value: "left", label: "Image left" },
    { value: "right", label: "Image right" },
  ],
};

const HERO: SectionDef = {
  type: "hero",
  label: "Hero banner",
  description: "Full-width image, heading, text and buttons.",
  scope: "template",
  category: "Hero & banners",
  thumb: "hero",
  fields: [
    {
      name: "backgroundImage",
      label: "Background image",
      kind: "image",
      group: "Background",
    },
    {
      name: "overlay",
      label: "Image overlay",
      kind: "slider",
      group: "Background",
      min: 0,
      max: 100,
      step: 5,
      unit: "%",
      help: "Darkens the photo so the headline stays readable.",
    },
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "CAPABILITIES",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    { name: "body", label: "Body", kind: "richtext", group: "Content" },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
    },
    {
      name: "buttonAction",
      label: "Button action",
      kind: "link",
      group: "Button",
    },
  ],
};

const FEATURE_GRID: SectionDef = {
  type: "feature_grid",
  label: "Icon cards",
  description: "Grid of cards with icon, title and text.",
  scope: "template",
  category: "Cards & lists",
  thumb: "cards",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "CONTENTS",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    {
      name: "items",
      label: "Cards",
      kind: "repeater",
      group: "Cards",
      maxItems: 6,
      itemNoun: "card",
      itemTitleField: "title",
      itemFields: [
        {
          name: "icon",
          label: "Icon",
          kind: "icon",
          help: "The amber tile behind it is applied automatically.",
        },
        { name: "title", label: "Title", kind: "text", maxLength: 80 },
        {
          name: "body",
          label: "Description",
          kind: "textarea",
          maxLength: 160,
        },
      ],
    },
    {
      name: "cardStyle",
      label: "Card style",
      kind: "select",
      group: "Style",
      options: [
        { value: "outline", label: "Outlined" },
        { value: "solid", label: "Solid surface" },
      ],
    },
  ],
};

const SPLIT_CTA: SectionDef = {
  type: "split_cta",
  label: "Call to action",
  description: "Big heading, button and photo.",
  scope: "template",
  category: "Calls to action",
  thumb: "cta",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "PROJECT SPECIFIC",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    { name: "body", label: "Body", kind: "textarea", group: "Content" },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
    },
    {
      name: "buttonAction",
      label: "Button action",
      kind: "link",
      group: "Button",
    },
    { name: "image", label: "Image", kind: "image", group: "Image" },
    IMAGE_POSITION,
  ],
};

const TEXT_IMAGE: SectionDef = {
  type: "text_image",
  label: "Text + image",
  description: "Coloured text block beside a photo.",
  scope: "template",
  category: "Text & image",
  thumb: "split",
  fields: [
    { name: "eyebrow", label: "Eyebrow", kind: "text", group: "Content" },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    { name: "body", label: "Body", kind: "richtext", group: "Content" },
    { name: "image", label: "Image", kind: "image", group: "Image" },
    IMAGE_POSITION,
  ],
};

const RICH_TEXT: SectionDef = {
  type: "rich_text",
  label: "Rich text",
  description: "Free-form text with headings, links and lists.",
  scope: "template",
  category: "Text & image",
  thumb: "richtext",
  fields: [
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    { name: "body", label: "Body", kind: "richtext", group: "Content" },
  ],
};

const CHECKLIST: SectionDef = {
  type: "checklist_columns",
  label: "Checklist columns",
  description: "Intro, photo and columns of tick-list items.",
  scope: "template",
  category: "Cards & lists",
  thumb: "checklist",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "SAFETY IN MOTION",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    { name: "body", label: "Body", kind: "richtext", group: "Content" },
    { name: "image", label: "Image", kind: "image", group: "Image" },
    IMAGE_POSITION,
    {
      name: "columns",
      label: "Columns",
      kind: "repeater",
      group: "Columns",
      maxItems: 4,
      itemNoun: "column",
      itemTitleField: "title",
      itemFields: [
        {
          name: "icon",
          label: "Icon",
          kind: "icon",
          group: "Column",
          help: "The amber tile behind it is applied automatically.",
        },
        {
          name: "title",
          label: "Title",
          kind: "text",
          group: "Column",
          maxLength: 40,
        },
        {
          name: "items",
          label: "Checklist items",
          kind: "repeater",
          group: "Checklist items",
          maxItems: 10,
          itemNoun: "item",
          itemTitleField: "text",
          itemFields: [
            { name: "text", label: "Text", kind: "text", maxLength: 60 },
          ],
        },
      ],
    },
  ],
};

const TAG_LIST: SectionDef = {
  type: "tag_list",
  label: "Tag list",
  description: "Short labels in a row, like coverage types.",
  scope: "template",
  category: "Cards & lists",
  thumb: "tags",
  fields: [
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    {
      name: "tags",
      label: "Tags",
      kind: "repeater",
      group: "Tags",
      maxItems: 12,
      itemNoun: "tag",
      itemTitleField: "label",
      itemFields: [
        { name: "label", label: "Label", kind: "text", maxLength: 32 },
      ],
    },
  ],
};

const LOGO_STRIP: SectionDef = {
  type: "logo_strip",
  label: "Logo strip",
  description: "A band of partner, client or certification logos.",
  scope: "template",
  category: "Logos & proof",
  thumb: "logos",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "TRUSTED BY",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "text",
      group: "Content",
      maxLength: 60,
    },
    {
      name: "logos",
      label: "Logos",
      kind: "repeater",
      group: "Logos",
      maxItems: 12,
      itemNoun: "logo",
      itemTitleField: "name",
      itemFields: [
        {
          name: "image",
          label: "Logo file",
          kind: "image",
          group: "Logo",
          help: "PNG or SVG, on a transparent background.",
        },
        {
          name: "name",
          label: "Name",
          kind: "text",
          group: "Logo",
          maxLength: 40,
        },
        {
          name: "alt",
          label: "Alt text",
          kind: "text",
          group: "Logo",
          help: "What a screen reader reads instead of the image.",
        },
        { name: "link", label: "Link (optional)", kind: "page", group: "Logo" },
      ],
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "amber", label: "Yellow", swatch: "#fca311" },
        { value: "ink", label: "Dark", swatch: "#141b2d" },
        { value: "light", label: "Light", swatch: "#e9edf1" },
      ],
    },
  ],
};

const CASE_STUDIES: SectionDef = {
  type: "case_studies",
  label: "Case studies",
  description: "Pull projects straight from Industrial Portfolio.",
  scope: "template",
  category: "Logos & proof",
  thumb: "studies",
  fields: [
    { name: "eyebrow", label: "Eyebrow", kind: "text", group: "Content" },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    {
      name: "cardSource",
      label: "Card source",
      kind: "select",
      group: "Case studies",
      display: "segmented",
      options: [
        { value: "portfolio", label: "From portfolio" },
        { value: "manual", label: "Enter manually" },
      ],
    },
    {
      /*
       * Links, not copies. A project edited in Industrial Portfolio changes
       * here too, which is the whole reason not to retype it.
       */
      name: "projects",
      label: "Case studies",
      kind: "portfolio",
      group: "Case studies",
      maxItems: 3,
      showLimit: true,
      itemNoun: "project",
      addLabel: "Select projects",
      showWhen: { field: "cardSource", equals: "portfolio", whenUnset: true },
      help: "Image, title and summary come from each project. Edit them in Industrial Portfolio.",
    },
    {
      name: "cards",
      label: "Cards",
      kind: "repeater",
      group: "Case studies",
      maxItems: 3,
      itemNoun: "card",
      itemTitleField: "title",
      showWhen: { field: "cardSource", equals: "manual" },
      itemFields: [
        { name: "image", label: "Image", kind: "image", group: "Card" },
        {
          name: "title",
          label: "Title",
          kind: "text",
          group: "Card",
          maxLength: 60,
        },
        {
          name: "summary",
          label: "Summary",
          kind: "textarea",
          group: "Card",
          maxLength: 160,
        },
      ],
    },
    {
      /*
       * Alternating is what the design does and what most pages want; the
       * fixed sides are there for the page where one photo has to lead.
       */
      name: "imageSide",
      label: "Image side",
      kind: "select",
      group: "Layout",
      display: "segmented",
      options: [
        { value: "alternate", label: "Alternate" },
        { value: "left", label: "Image left" },
        { value: "right", label: "Image right" },
      ],
    },
    {
      name: "cardColours",
      label: "Card colours",
      kind: "select",
      group: "Layout",
      display: "segmented",
      options: [
        { value: "mixed", label: "Dark / yellow" },
        { value: "dark", label: "All dark" },
      ],
    },
    {
      name: "linkText",
      label: "Link text",
      kind: "text",
      group: "Layout",
      placeholder: "READ MORE",
      maxLength: 24,
    },
  ],
};

const MENU_ITEM_FIELDS: FieldDef[] = [
  {
    name: "label",
    label: "Menu label",
    kind: "text",
    group: "Menu item",
    maxLength: 24,
  },
  {
    name: "kind",
    label: "Type",
    kind: "select",
    group: "Menu item",
    display: "segmented",
    options: [
      { value: "dropdown", label: "Dropdown menu" },
      { value: "link", label: "Single link" },
    ],
  },
  {
    name: "href",
    label: "Links to",
    kind: "text",
    group: "Menu item",
    placeholder: "/partnerships",
    showWhen: { field: "kind", equals: "link" },
  },
  {
    name: "links",
    label: "Dropdown links",
    kind: "repeater",
    group: "Dropdown links",
    maxItems: 10,
    itemNoun: "link",
    itemTitleField: "label",
    expand: "inline",
    showWhen: { field: "kind", equals: "dropdown" },
    itemFields: [
      { name: "label", label: "Label", kind: "text", maxLength: 40 },
      { name: "href", label: "Links to", kind: "text" },
    ],
  },
];

const HEADER: SectionDef = {
  type: "header",
  label: "Header",
  description: "Logo, navigation and the header call to action.",
  scope: "global",
  fields: [
    {
      name: "logo",
      label: "Logo",
      kind: "image",
      group: "Logo & tagline",
      collapsedByDefault: true,
    },
    {
      name: "tagline",
      label: "Tagline",
      kind: "text",
      group: "Logo & tagline",
      collapsedByDefault: true,
      placeholder: "STRUCTURAL MOVING SINCE 1956",
    },
    {
      name: "menu",
      label: "Main menu",
      kind: "repeater",
      group: "Main menu",
      maxItems: 8,
      itemNoun: "menu item",
      itemTitleField: "label",
      /* Shallow enough to edit in place: a label and a short list of links. */
      expand: "inline",
      itemFields: MENU_ITEM_FIELDS,
      help: "A new page only appears in the navigation once it is added here.",
    },
    {
      name: "topLinks",
      label: "Top links",
      kind: "repeater",
      group: "Top links",
      maxItems: 6,
      itemNoun: "link",
      itemTitleField: "label",
      expand: "inline",
      collapsedByDefault: true,
      itemFields: [
        { name: "label", label: "Label", kind: "text", maxLength: 24 },
        { name: "href", label: "Links to", kind: "text" },
      ],
    },
    {
      name: "switchIndustrial",
      label: "Industrial label",
      kind: "text",
      group: "Industrial / Residential switch",
      collapsedByDefault: true,
      maxLength: 20,
    },
    {
      name: "switchIndustrialHref",
      label: "Industrial links to",
      kind: "text",
      group: "Industrial / Residential switch",
      collapsedByDefault: true,
      placeholder: "/industrial",
    },
    {
      name: "switchResidential",
      label: "Residential label",
      kind: "text",
      group: "Industrial / Residential switch",
      collapsedByDefault: true,
      maxLength: 20,
    },
    {
      name: "switchResidentialHref",
      label: "Residential links to",
      kind: "text",
      group: "Industrial / Residential switch",
      collapsedByDefault: true,
      placeholder: "/residential",
    },
    {
      name: "ctaLabel",
      label: "Button label",
      kind: "text",
      group: "Header button",
      maxLength: 28,
      collapsedByDefault: true,
    },
    {
      name: "ctaAction",
      label: "Link to",
      kind: "link",
      group: "Header button",
      collapsedByDefault: true,
    },
  ],
};

const FOOTER: SectionDef = {
  type: "footer",
  label: "Footer",
  description: "Office details, link columns and the legal line.",
  scope: "global",
  fields: [
    {
      name: "tagline",
      label: "Tagline",
      kind: "textarea",
      group: "Brand & contact",
      maxLength: 120,
    },
    { name: "phone", label: "Phone", kind: "text", group: "Brand & contact" },
    { name: "email", label: "Email", kind: "text", group: "Brand & contact" },
    {
      name: "columns",
      label: "Link columns",
      kind: "repeater",
      group: "Link columns",
      maxItems: 4,
      itemNoun: "column",
      itemTitleField: "title",
      itemFields: [
        {
          name: "title",
          label: "Column title",
          kind: "text",
          group: "Column",
          maxLength: 24,
        },
        {
          name: "links",
          label: "Links",
          kind: "repeater",
          group: "Links",
          maxItems: 12,
          itemNoun: "link",
          itemTitleField: "label",
          expand: "inline",
          itemFields: [
            { name: "label", label: "Label", kind: "text", maxLength: 40 },
            { name: "href", label: "Links to", kind: "text" },
          ],
        },
      ],
    },
    {
      name: "offices",
      label: "Office locations",
      kind: "repeater",
      group: "Office locations",
      maxItems: 8,
      itemNoun: "location",
      itemTitleField: "name",
      itemFields: [
        {
          name: "name",
          label: "Name",
          kind: "text",
          group: "Location",
          maxLength: 40,
        },
        {
          name: "address",
          label: "Address",
          kind: "textarea",
          group: "Location",
          maxLength: 120,
        },
        { name: "phone", label: "Phone", kind: "text", group: "Location" },
      ],
    },
    {
      name: "social",
      label: "Social links",
      kind: "repeater",
      group: "Social links",
      maxItems: 6,
      itemNoun: "link",
      itemTitleField: "network",
      expand: "inline",
      collapsedByDefault: true,
      itemFields: [
        { name: "network", label: "Network", kind: "text", maxLength: 24 },
        { name: "href", label: "Profile URL", kind: "text" },
      ],
    },
    {
      name: "legal",
      label: "Copyright line",
      kind: "text",
      group: "Copyright",
      collapsedByDefault: true,
      placeholder: "© Nickel Bros. All rights reserved.",
    },
  ],
};

/**
 * One bullet list, defined once.
 *
 * Two layouts use it - with a photo and without - and a list that meant
 * something slightly different in each would be the start of the drift the
 * shared image-position field already avoids.
 */
const BULLETS: FieldDef = {
  name: "bullets",
  label: "Bullet list",
  kind: "repeater",
  group: "Bullet list",
  maxItems: 10,
  itemNoun: "item",
  itemTitleField: "text",
  itemFields: [{ name: "text", label: "Text", kind: "text", maxLength: 80 }],
};

const BULLET_LIST: SectionDef = {
  type: "bullet_list",
  label: "Text + bullets",
  description: "Heading, intro text and a list of bullet points.",
  scope: "template",
  category: "Cards & lists",
  thumb: "bullets",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "WHAT WE DO",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    { name: "body", label: "Body", kind: "richtext", group: "Content" },
    BULLETS,
  ],
};

const IMAGE_BULLETS: SectionDef = {
  type: "image_bullets",
  label: "Image + bullets",
  description: "Photo beside a heading, text and bullet points.",
  scope: "template",
  category: "Text & image",
  thumb: "photolist",
  fields: [
    { name: "image", label: "Image", kind: "image", group: "Image" },
    IMAGE_POSITION,
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "ROUTE PLANNING",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    { name: "body", label: "Body", kind: "richtext", group: "Content" },
    BULLETS,
  ],
};

const STATS_BAND: SectionDef = {
  type: "stats_band",
  label: "Stats row",
  description: "Heading, a link button and a row of numbers.",
  scope: "template",
  category: "Logos & proof",
  thumb: "stats",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "RECENT WORK",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
    },
    { name: "buttonLink", label: "Button link", kind: "page", group: "Button" },
    {
      /* Four is what fits on one line before the numbers stop reading as a
         row and start reading as a table. */
      name: "stats",
      label: "Stats",
      kind: "repeater",
      group: "Stats",
      maxItems: 4,
      expand: "inline",
      itemNoun: "stat",
      itemTitleField: "value",
      itemFields: [
        {
          name: "value",
          label: "Value",
          kind: "text",
          maxLength: 16,
          placeholder: "700 tons",
        },
        { name: "label", label: "Label", kind: "text", maxLength: 60 },
      ],
    },
  ],
};

const SERVICE_LINKS: SectionDef = {
  type: "service_links",
  label: "Service links",
  description: "Heading beside a list of links to other pages.",
  scope: "template",
  category: "Cards & lists",
  thumb: "links",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "PLAN THE WHOLE MOVE",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    {
      name: "links",
      label: "Service links",
      kind: "repeater",
      group: "Service links",
      maxItems: 8,
      expand: "inline",
      itemNoun: "link",
      itemTitleField: "label",
      itemFields: [
        { name: "page", label: "Page", kind: "page" },
        {
          name: "label",
          label: "Label (optional)",
          kind: "text",
          maxLength: 60,
          help: "Defaults to the page name.",
        },
      ],
    },
  ],
};

const CTA_BANNER: SectionDef = {
  type: "cta_banner",
  label: "CTA banner",
  description: "Full-width band with a heading and one button.",
  scope: "template",
  category: "Calls to action",
  thumb: "band",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "GET STARTED",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 60,
    },
    { name: "subtext", label: "Subtext", kind: "text", group: "Content" },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
    },
    { name: "buttonLink", label: "Link to", kind: "page", group: "Button" },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "amber", label: "Yellow", swatch: "#fca311" },
        { value: "ink", label: "Dark", swatch: "#141b2d" },
      ],
    },
  ],
};

const HIGHLIGHT_STATEMENT: SectionDef = {
  type: "highlight_statement",
  label: "Statement",
  description: "Heading and text with one large pull-quote.",
  scope: "template",
  category: "Text & image",
  thumb: "statement",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "EQUIPMENT",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
    },
    { name: "body", label: "Body", kind: "richtext", group: "Content" },
    {
      name: "showHighlight",
      label: "Show highlight",
      kind: "toggle",
      group: "Highlight statement",
      help: "Large text under the body.",
    },
    {
      name: "statement",
      label: "Statement",
      kind: "textarea",
      group: "Highlight statement",
      maxLength: 160,
      showWhen: { field: "showHighlight", equals: true, whenUnset: true },
    },
  ],
};

const MAP_COVERAGE: SectionDef = {
  type: "map_coverage",
  label: "Coverage map",
  description: "Labelled notes beside a map image.",
  scope: "template",
  category: "Text & image",
  thumb: "map",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "COVERAGE",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 60,
    },
    {
      name: "blocks",
      label: "Text blocks",
      kind: "repeater",
      group: "Text blocks",
      maxItems: 4,
      expand: "inline",
      itemNoun: "text block",
      itemTitleField: "label",
      itemFields: [
        {
          name: "label",
          label: "Label",
          kind: "text",
          maxLength: 40,
          placeholder: "HOME BASE:",
        },
        { name: "text", label: "Text", kind: "textarea", maxLength: 200 },
      ],
    },
    { name: "map", label: "Map image", kind: "image", group: "Map" },
    {
      name: "mapAlt",
      label: "Alt text",
      kind: "text",
      group: "Map",
      help: "What a screen reader reads instead of the map.",
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
    },
    { name: "buttonLink", label: "Link to", kind: "page", group: "Button" },
  ],
};

export const SECTION_LIBRARY: SectionDef[] = [
  HERO,
  TEXT_IMAGE,
  IMAGE_BULLETS,
  BULLET_LIST,
  FEATURE_GRID,
  CHECKLIST,
  HIGHLIGHT_STATEMENT,
  STATS_BAND,
  SERVICE_LINKS,
  MAP_COVERAGE,
  LOGO_STRIP,
  CASE_STUDIES,
  TAG_LIST,
  SPLIT_CTA,
  CTA_BANNER,
  RICH_TEXT,
  HEADER,
  FOOTER,
];

export const sectionDef = (type: string): SectionDef | undefined =>
  SECTION_LIBRARY.find((s) => s.type === type);

/** Sections an editor may add to a page body. */
export const addableSections = () =>
  SECTION_LIBRARY.filter((s) => s.scope === "template");

/** Field definitions bucketed into the panel's collapsible groups. */
export function fieldGroups(def: SectionDef) {
  return groupFields(def.fields);
}

/** Bucket any field list into the panel's collapsible groups. */
export function groupFields(fields: FieldDef[]) {
  const order: string[] = [];
  const groups = new Map<string, FieldDef[]>();
  fields.forEach((field) => {
    const name = field.group ?? "Content";
    if (!groups.has(name)) {
      groups.set(name, []);
      order.push(name);
    }
    groups.get(name)!.push(field);
  });
  return order.map((name) => ({ name, fields: groups.get(name)! }));
}

/**
 * A repeater whose rows are a single line of text — a checklist item, a tag.
 * Those are edited in place; rows with an icon, an image or a nested list of
 * their own are opened in a panel of their own instead.
 */
export function isInlineList(field: FieldDef): boolean {
  const fields = field.itemFields ?? [];
  return fields.length === 1 && fields[0].kind === "text";
}

/** An empty row for a repeater, with every field present. */
export function blankItem(fields: FieldDef[] = []): SectionItem {
  const row: SectionItem = {};
  fields.forEach((field) => {
    if (field.kind === "repeater" || field.kind === "portfolio")
      row[field.name] = [] as never;
    else if (field.kind === "image" || field.kind === "file")
      row[field.name] = undefined;
    else if (field.kind === "select")
      row[field.name] = field.options?.[0]?.value ?? "";
    // A toggle that starts off hides the thing it controls before the admin
    // has seen it, so the content it guards is on until they turn it off.
    else if (field.kind === "toggle") row[field.name] = true as never;
    else row[field.name] = "";
  });
  return row;
}

/** A fresh section of the given type, with every field empty but present. */
export function blankSection(type: string, order: number): PageSectionData {
  const def = sectionDef(type);
  const data: Record<string, unknown> = {};

  def?.fields.forEach((field) => {
    if (field.kind === "repeater" || field.kind === "portfolio")
      data[field.name] = [];
    else if (field.kind === "slider") data[field.name] = field.min ?? 0;
    else if (field.kind === "link") data[field.name] = { mode: "page" };
    else if (field.kind === "image" || field.kind === "file") data[field.name] = null;
    else if (field.kind === "icon") data[field.name] = "";
    else if (field.kind === "toggle") data[field.name] = true;
    else if (field.kind === "select") data[field.name] = field.options?.[0]?.value ?? "";
    else data[field.name] = "";
  });

  return {
    // Date alone collides when two sections are added in the same tick.
    key: `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    order,
    data,
  };
}

/* ------------------------------------------------------------------ */
/* Sample content                                                      */
/* ------------------------------------------------------------------ */

/**
 * What a freshly added section arrives filled with.
 *
 * An empty section looks broken in the preview and gives the admin nothing
 * to aim at, so each layout ships with placeholder copy to overwrite. This
 * is editor scaffolding only — it never reaches the database until the
 * admin saves, and the seed script stays content-free.
 */
const SAMPLES: Record<string, Record<string, unknown>> = {
  hero: {
    eyebrow: "CAPABILITIES",
    heading: "Replace this with the headline for this page",
    body: "<p>One or two sentences on what this page is for.</p>",
    buttonLabel: "Get a quote",
    overlay: 45,
  },
  text_image: {
    eyebrow: "OVERVIEW",
    heading: "A heading for this block",
    body: "<p>Describe the service, the process or the guarantee here.</p>",
    imagePosition: "right",
  },
  feature_grid: {
    eyebrow: "CONTENTS",
    heading: "What this section covers",
    cardStyle: "outline",
    items: [
      { icon: "", title: "First point", body: "A sentence about this point." },
      { icon: "", title: "Second point", body: "A sentence about this point." },
      { icon: "", title: "Third point", body: "A sentence about this point." },
    ],
  },
  checklist_columns: {
    eyebrow: "HOW IT RUNS",
    imagePosition: "right",
    heading: "What the work covers, stage by stage",
    body: "<p>One or two sentences on how the stages fit together.</p>",
    columns: [
      {
        icon: "",
        title: "Plan",
        items: [{ text: "Site survey" }, { text: "Route check" }, { text: "Permits" }],
      },
      {
        icon: "",
        title: "Move",
        items: [{ text: "Lift" }, { text: "Transport" }, { text: "Set down" }],
      },
      {
        icon: "",
        title: "Finish",
        items: [{ text: "Levelling" }, { text: "Sign-off" }, { text: "Handover" }],
      },
    ],
  },
  logo_strip: {
    eyebrow: "TRUSTED BY",
    heading: "Leaders across industries",
    background: "amber",
    logos: [{ name: "Partner name", image: null, alt: "", link: "" }],
  },
  bullet_list: {
    eyebrow: "WHAT WE DO",
    heading: "A heading for this list",
    body: "<p>One or two sentences before the points below.</p>",
    bullets: [
      { text: "First point" },
      { text: "Second point" },
      { text: "Third point" },
    ],
  },
  image_bullets: {
    eyebrow: "HOW IT WORKS",
    heading: "A heading beside the photo",
    body: "<p>One or two sentences before the points below.</p>",
    imagePosition: "left",
    bullets: [
      { text: "First point" },
      { text: "Second point" },
      { text: "Third point" },
    ],
  },
  highlight_statement: {
    eyebrow: "EQUIPMENT",
    heading: "A heading for this block",
    body: "<p>The detail goes here, and the line below carries the point.</p>",
    showHighlight: true,
    statement: "The one sentence worth pulling out of the paragraph above.",
  },
  stats_band: {
    eyebrow: "RECENT WORK",
    heading: "Numbers from a recent job",
    buttonLabel: "View all projects",
    stats: [
      { value: "700 tons", label: "what was moved" },
      { value: "150 ft", label: "how far it was lifted" },
      { value: "500 tons", label: "what it was moved on" },
    ],
  },
  service_links: {
    eyebrow: "RELATED SERVICES",
    heading: "A heading beside these links",
    links: [{ page: "", label: "" }],
  },
  map_coverage: {
    eyebrow: "COVERAGE",
    heading: "Where we work",
    blocks: [
      { label: "HOME BASE:", text: "The regions worked from this base." },
      { label: "WHEN THE JOB CALLS FOR IT:", text: "How much further we go." },
    ],
    mapAlt: "",
    buttonLabel: "See the full coverage map",
  },
  cta_banner: {
    eyebrow: "GET STARTED",
    heading: "Ask the question this page answers",
    subtext: "Ask our team for a solution.",
    buttonLabel: "Talk to our engineers",
    background: "amber",
  },
  case_studies: {
    eyebrow: "PROVEN ON THE JOB",
    heading: "Recent projects",
    cardSource: "portfolio",
    projects: [],
    cards: [],
    imageSide: "alternate",
    cardColours: "mixed",
    linkText: "READ MORE",
  },
  tag_list: {
    heading: "What we cover",
    tags: [
      { label: "First tag" },
      { label: "Second tag" },
      { label: "Third tag" },
    ],
  },
  split_cta: {
    eyebrow: "PROJECT SPECIFIC",
    heading: "Tell us about your project",
    body: "A line that explains what happens after they click.",
    buttonLabel: "Start here",
  },
  rich_text: {
    heading: "Section heading",
    body: "<p>Write the page copy here. Headings, links and lists all work.</p>",
  },
};

/** A new section pre-filled with sample content for the admin to replace. */
export function sampleSection(type: string, order: number): PageSectionData {
  const section = blankSection(type, order);
  const sample = SAMPLES[type];
  if (sample) section.data = { ...section.data, ...structuredClone(sample) };
  return section;
}

/**
 * The list field of a section — the one whose rows appear as blocks in the
 * tree. A section may declare two (linked projects and manual cards); `data`
 * picks the one currently in play.
 */
export const repeaterField = (
  def?: SectionDef,
  data?: Record<string, unknown>
): FieldDef | undefined =>
  def?.fields.find(
    (f) =>
      (f.kind === "repeater" || f.kind === "portfolio") && visible(f, data)
  );

/** Whether a field's `showWhen` condition is met by the section's data. */
export function visible(field: FieldDef, data?: Record<string, unknown>): boolean {
  if (!field.showWhen) return true;
  const current = data?.[field.showWhen.field];
  // Never written means the controlling field is still on its default, and
  // each condition states what that is rather than this guessing at it.
  if (current === undefined || current === "")
    return field.showWhen.whenUnset ?? false;
  return current === field.showWhen.equals;
}
