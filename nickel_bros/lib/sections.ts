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
  | "chips"
  | "email"
  | "linked"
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
  /**
   * `select` and `chips`. `swatch` draws the colour the option stands for;
   * `note` is the second line a chip or option carries.
   */
  options?: { value: string; label: string; swatch?: string; note?: string }[];
  /**
   * `linked` only — which field of the collection item feeds this one, as
   * the admin knows it: "Sector", "Cover image". The editor shows the
   * previewed item's value and refuses to edit it, because the place to
   * change it is the item, not the page it happens to be rendered on.
   */
  linkedFrom?: string;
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
  showWhen?: {
    field: string;
    /** A list means any one of them. */
    equals: string | boolean | string[];
    whenUnset?: boolean;
  };
  /** Which of `SectionDef.tabs` this field sits under. */
  tab?: string;
  help?: string;
}

export interface SectionDef {
  type: string;
  /** Name shown in the tree, the preview tag and the panel header. */
  label: string;
  /** One line in the "Add section" library. */
  description: string;
  fields: FieldDef[];
  /**
   * Where this section may be used.
   *
   * `template` is the ordinary page body, and the only scope the Add
   * section library offers. The rest are placed by the kind of page they
   * belong to: `global` on the header and footer, `collection` on a page
   * that lists records, `item` on the one page design every record of a
   * collection renders in.
   */
  scope: "template" | "global" | "collection" | "item";
  /**
   * Which of the panel's tabs a field belongs to. A section declares tabs
   * only when its settings genuinely split — a form's wording, where its
   * submissions go, and how it looks are three different jobs, and
   * stacking all three in one scroll buries the middle one.
   */
  tabs?: { id: string; label: string }[];
  /** Which Add-section category this layout sits under. */
  category?: SectionCategory;
  /**
   * The section type this one is drawn by. Set only where two entries share
   * a renderer, so the library can say so rather than implying the site has
   * two designs where it has one.
   */
  reuses?: string;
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
    | "search"
    | "grid"
    | "form"
    | "gallery"
    | "richtext"
    | "gateway"
    | "timeline"
    | "duo"
    | "quote"
    | "carousel"
    | "faq"
    | "mail";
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
      showWhen: { field: "tone", equals: "ink", whenUnset: true },
    },
    {
      name: "tone",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "ink", label: "Dark", swatch: "#0f1115" },
        { value: "light", label: "Light", swatch: "#ffffff" },
      ],
      help: "Light puts cream cards, each with a round icon, on white, the way the Residential pages draw them. Dark is the same grid on charcoal, with the icon in a filled amber square.",
    },
    {
      name: "columns",
      label: "Cards across",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "four", label: "Four" },
        { value: "three", label: "Three" },
      ],
      help: "Light cards only. Three makes the cards wider, with a slightly smaller icon tile.",
      showWhen: { field: "tone", equals: "light" },
    },
    {
      name: "variant",
      label: "Grid style",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "panel", label: "Panel" },
        { value: "band", label: "Page band" },
      ],
      help: "Page band is the Logistic Management drawing: the charcoal of the other bands, the band's own heading rhythm, and the tile titles in the text face.",
      showWhen: { field: "tone", equals: "ink" },
    },
    {
      name: "tileSize",
      label: "Icon tile",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "standard", label: "Standard" },
        { value: "large", label: "Large" },
      ],
      help: "Light cards only. Large is the 64px tile the Developer Resources page draws, whatever the number of cards.",
      showWhen: { field: "tone", equals: "light" },
    },
    {
      name: "subheading",
      label: "Line under the heading",
      kind: "textarea",
      group: "Content",
      maxLength: 200,
      help: "Light cards only.",
      showWhen: { field: "tone", equals: "light" },
    },
    {
      name: "headingGap",
      label: "Space under heading",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "tight", label: "Tight" },
        { value: "normal", label: "Normal" },
        { value: "roomy", label: "Roomy" },
      ],
      showWhen: { field: "tone", equals: "light" },
    },
    {
      name: "note",
      label: "Line under the cards",
      kind: "textarea",
      group: "Content",
      maxLength: 260,
      help: "Light cards only. One line of text under the row.",
      showWhen: { field: "tone", equals: "light" },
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
    {
      name: "headingHighlight",
      label: "Picked out in yellow",
      kind: "text",
      group: "Content",
      maxLength: 24,
      help: "The opening words of the heading to set in yellow, such as a figure. Must match how they are spelt above.",
    },
    { name: "body", label: "Body", kind: "textarea", group: "Content" },
    {
      name: "note",
      label: "Note under the body",
      kind: "textarea",
      group: "Content",
      help: "A smaller paragraph after the body.",
    },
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
    {
      name: "secondButtonLabel",
      label: "Second button label",
      kind: "text",
      group: "Button",
      help: "Residential yellow only. An outlined button beside the first.",
    },
    {
      name: "secondButtonAction",
      label: "Second button action",
      kind: "link",
      group: "Button",
    },
    { name: "image", label: "Image", kind: "image", group: "Image" },
    IMAGE_POSITION,
    {
      name: "tone",
      label: "Panel colour",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "amber", label: "Yellow", swatch: "#ffaf00" },
        { value: "bone", label: "Cream", swatch: "#f4f1e9" },
        { value: "ink", label: "Dark", swatch: "#252723" },
        { value: "yellow", label: "Residential yellow", swatch: "#ffb81c" },
      ],
      help: "Residential yellow is the closing panel of the Residential pages: a short line under the heading and a black button. Cream sets the button in yellow and the text larger, as on a division panel. Dark is the portfolio panel: white text on charcoal with an outlined button.",
    },
    {
      name: "spacing",
      label: "Spacing",
      kind: "select",
      group: "Style",
      display: "segmented",
      showWhen: { field: "tone", equals: "yellow" },
      options: [
        { value: "", label: "Close" },
        { value: "roomy", label: "Roomy" },
      ],
      help: "Roomy is how the Resources drawings set the panel out: 16 between the lines and 60 down to the button.",
    },
    {
      name: "arrangement",
      label: "Arrangement",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "stacked", label: "Together" },
        { value: "spread", label: "Heading top, text low" },
      ],
      help: "Spread puts the heading at the top of the panel and the text and button at the foot.",
    },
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
    {
      name: "headingSize",
      label: "Heading size",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "", label: "Section" },
        { value: "panel", label: "Panel" },
      ],
      help: "Panel is the smaller 48 the Resources drawings use beside a photograph; Section is the 68 a full-width heading takes.",
    },
    { name: "image", label: "Image", kind: "image", group: "Image" },
    IMAGE_POSITION,
    {
      name: "tone",
      label: "Panel colour",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "ink", label: "Dark", swatch: "#0f1115" },
        { value: "sage", label: "Sage", swatch: "#d9ddd2" },
        { value: "yellow", label: "Yellow", swatch: "#ffb81c" },
        { value: "cream", label: "Cream", swatch: "#f4f1e9" },
        { value: "charcoal", label: "Charcoal", swatch: "#171813" },
        { value: "slate", label: "Slate", swatch: "#252723" },
        { value: "onyx", label: "Charcoal, big heading", swatch: "#171813" },
        { value: "white", label: "White", swatch: "#ffffff" },
        { value: "amber", label: "Amber", swatch: "#ffaf00" },
      ],
      help: "Cream and Charcoal are the Residential service panels: a 56px heading, with a bulleted body on cream and a yellow button on charcoal. White and Amber are for the Audience panel style.",
    },
    {
      name: "panelHeight",
      label: "Panel height",
      kind: "slider",
      group: "Style",
      min: 0,
      max: 800,
      step: 1,
      unit: "px",
      help: "The height the drawing gives this band. At zero the panel takes the height of what is in it, with a floor set by the panel style. Only the audience panels read it.",
    },
    {
      name: "variant",
      label: "Panel style",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "service", label: "Service page" },
        { value: "story", label: "Story page" },
        { value: "audience", label: "Audience panel" },
        { value: "resource", label: "Resource panel" },
      ],
      help: "Audience is the Winners page's run of panels, one for each reader: Cream, Sage, White, Charcoal or Amber, with the heading at 68px (56px on Cream), a half-screen photo, and a button on Charcoal and Amber. White sets the paragraph large and bold. Yellow and Cream panels only otherwise. Story is the Why Upcycled Homes pair: a 588 tall panel, with a smaller heading and a longer paragraph on yellow and a larger heading on cream.",
    },
    {
      name: "emphasis",
      label: "Highlighted line",
      kind: "textarea",
      group: "Content",
      maxLength: 240,
      help: "Resource panels only. A bold line set under the paragraph. A Cream panel with one is the tall version (477); without one it is the short version (442). Charcoal is 507.",
      showWhen: { field: "variant", equals: "resource" },
    },
    {
      name: "bodyStyle",
      label: "Paragraph",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "soft", label: "Narrow, soft" },
        { value: "full", label: "Wide, dark" },
      ],
      help: "Yellow panels only.",
      showWhen: { field: "tone", equals: "yellow" },
    },
    {
      name: "logos",
      label: "Certification marks",
      kind: "repeater",
      group: "Marks",
      maxItems: 6,
      itemNoun: "mark",
      itemTitleField: "name",
      itemFields: [
        { name: "image", label: "Image", kind: "image" },
        {
          name: "name",
          label: "Name",
          kind: "text",
          maxLength: 40,
          help: "Read out where the picture will not load.",
        },
      ],
      help: "A row of marks below the paragraph, as the Credentials panel has them. Sage and yellow panels only.",
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
      help: "Leave empty for a panel with no button.",
    },
    {
      name: "buttonAction",
      label: "Button action",
      kind: "link",
      group: "Button",
    },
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
      name: "skin",
      label: "Panel style",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "", label: "Standard" },
        { value: "resource", label: "Resources page" },
      ],
      help: "The Resources style keeps the band inside the page margin and gives every checklist line a tile of its own.",
    },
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
    {
      name: "note",
      label: "Note below",
      kind: "text",
      group: "Content",
      help: "One line under the labels, for a caveat such as how limits are set.",
    },
    {
      name: "layout",
      label: "Shape",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "chips", label: "Chips" },
        { value: "grid", label: "Ticked grid" },
      ],
      help: "Chips run the labels together in a line. The grid gives each one a tile of its own with a tick.",
    },
    {
      name: "columns",
      label: "Tiles per line",
      kind: "select",
      group: "Style",
      display: "segmented",
      showWhen: { field: "layout", equals: "grid" },
      options: [
        { value: "", label: "Three" },
        { value: "row", label: "All in one line" },
      ],
      help: "One line suits five short covers; three to a line suits six longer ones.",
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
      maxItems: 30,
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
      name: "layout",
      label: "Label sits",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "beside", label: "Beside" },
        { value: "above", label: "Above" },
      ],
      help: "Beside the logos, or centred above them.",
    },
    {
      name: "labelSize",
      label: "Label size",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "small", label: "Small" },
        { value: "large", label: "Large" },
      ],
      help: "Large is the Residential drawing: a wider label with a rule after it, and more room between the logos.",
    },
    {
      name: "logoHeight",
      label: "Logo height",
      kind: "slider",
      group: "Style",
      min: 40,
      max: 160,
      step: 4,
      unit: "px",
      help: "How tall the band is. Each logo keeps its own shape inside it, so a wide wordmark comes out shorter than a square crest.",
    },
    {
      name: "dividers",
      label: "Rules between logos",
      kind: "toggle",
      group: "Style",
    },
    {
      name: "scroll",
      label: "Scroll the logos",
      kind: "toggle",
      group: "Style",
      help: "The row drifts sideways and loops. It pauses when someone points at it, and holds still for anyone who has asked for less motion.",
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "amber", label: "Yellow", swatch: "#ffaf00" },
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
      name: "layout",
      label: "Layout",
      kind: "select",
      group: "Layout",
      display: "segmented",
      options: [
        { value: "grid", label: "Two columns" },
        { value: "cards", label: "Three cards" },
        { value: "feature", label: "One at a time" },
        { value: "rows", label: "Full-width bands" },
      ],
      help: "Three cards is the portfolio card, three to a line: photograph on top, then the client, a line about the job and a link to it. One at a time gives the project the full width of the page, with its name over the foot of the photograph and arrows to step through the rest. Full-width bands give each project a band of its own, half photograph and half words, with the photograph changing sides down the page and room for three figures.",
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
      maxItems: 8,
      itemNoun: "card",
      itemTitleField: "title",
      showWhen: { field: "cardSource", equals: "manual" },
      itemFields: [
        { name: "image", label: "Image", kind: "image", group: "Card" },
        { name: "action", label: "Card links to", kind: "link", group: "Card" },
        {
          name: "label",
          label: "Line above the title",
          kind: "text",
          group: "Card",
          /* Long enough for the client, the place and the years, which
             is what this line carries in the bands. */
          maxLength: 80,
        },
        {
          name: "title",
          label: "Title",
          kind: "text",
          group: "Card",
          maxLength: 60,
        },
        {
          name: "place",
          label: "Place",
          kind: "text",
          group: "Card",
          maxLength: 40,
          help: "Sits under the label, as Chilliwack, BC does on Heavy Lift and Installation.",
        },
        {
          name: "year",
          label: "Year",
          kind: "text",
          group: "Card",
          maxLength: 16,
          help: "Shown at the right of the label line.",
        },
        {
          name: "summary",
          label: "Summary",
          kind: "textarea",
          group: "Card",
          /* A card wants a line or two; a band is given a paragraph. */
          maxLength: 340,
          help: "On the two-column layout this is the Challenge.",
        },
        {
          name: "solution",
          label: "Solution",
          kind: "textarea",
          group: "Card",
          maxLength: 340,
          help: "Shown by the two-column layout under the summary, as a project page shows it. A project picked from the portfolio brings its own.",
        },
        {
          name: "figures",
          label: "Figures",
          kind: "repeater",
          group: "Card",
          maxItems: 3,
          itemNoun: "figure",
          itemTitleField: "value",
          help: "Shown by the full-width bands only, as a row of boxes under the paragraph.",
          itemFields: [
            { name: "value", label: "Figure", kind: "text", group: "Figure", maxLength: 12 },
            { name: "label", label: "What it counts", kind: "text", group: "Figure", maxLength: 28 },
          ],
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
      name: "cardHeight",
      label: "Band height",
      kind: "slider",
      group: "Layout",
      min: 0,
      max: 900,
      step: 1,
      unit: "px",
      help: "The height the drawing gives each band of this run. At zero every band takes the height of what is in it, with a 516 floor. Only the two-column layout reads it.",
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
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
      help: "The button under the row — leave it empty and there is no button.",
    },
    {
      name: "buttonAction",
      label: "Button action",
      kind: "link",
      group: "Button",
    },
    {
      name: "noteLabel",
      label: "Label beside the note",
      kind: "text",
      group: "Content",
      placeholder: "Also trusted with",
      showWhen: { field: "layout", equals: "cards" },
    },
    {
      name: "note",
      label: "Other clients",
      kind: "textarea",
      group: "Content",
      showWhen: { field: "layout", equals: "cards" },
      help: "A run of further project names under the cards, separated by | as the drawings have them.",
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
      name: "logoLight",
      label: "Logo on a white header",
      kind: "image",
      group: "Logo & tagline",
      help: "The plate used where the header is a white band rather than writing over a photograph. Leave it empty to use the same logo on both.",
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
        {
          name: "kind",
          label: "Shows",
          kind: "select",
          display: "segmented",
          options: [
            { value: "link", label: "A link" },
            { value: "dropdown", label: "A dropdown arrow" },
          ],
          help: "The Residential header draws an arrow for a dropdown.",
        },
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
        {
          name: "serving",
          label: "Area served",
          kind: "text",
          group: "Location",
          placeholder: "Serving Western Canada",
          help: "The line under the phone number.",
        },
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
    {
      name: "variant",
      label: "Style",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "panel", label: "Panel" },
        { value: "band", label: "Page band" },
      ],
      help: "Page band is the Partnerships drawing: a full band of the page at a set height, with the words centred in it.",
    },
    {
      name: "tone",
      label: "Band colour",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "ink", label: "Charcoal", swatch: "#171813" },
        { value: "amber", label: "Amber", swatch: "#ffaf00" },
      ],
      help: "The drawings run these turn and turn about down the page.",
      showWhen: { field: "variant", equals: "band" },
    },
    {
      name: "bandHeight",
      label: "Band height",
      kind: "slider",
      group: "Layout",
      min: 300, max: 900, step: 1, unit: "px",
      help: "The height the drawing gives the band. The photograph takes its shape from it, and the words sit in the middle.",
      showWhen: { field: "variant", equals: "band" },
    },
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
    {
      name: "layout",
      label: "Layout",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "band", label: "Dark band" },
        { value: "cells", label: "Light cells" },
      ],
      help: "Cells are a row of bordered boxes on white, the number over its label.",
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
      name: "secondButtonLabel",
      label: "Second button label",
      kind: "text",
      group: "Second button",
      help: "Optional. Drawn as an outline beside the first.",
    },
    {
      name: "secondButtonLink",
      label: "Link to",
      kind: "page",
      group: "Second button",
    },
    {
      name: "secondButtonTone",
      label: "Second button style",
      kind: "select",
      group: "Second button",
      display: "segmented",
      options: [
        { value: "outline", label: "Outline" },
        { value: "white", label: "White" },
      ],
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "amber", label: "Yellow", swatch: "#ffaf00" },
        { value: "yellow", label: "Residential yellow", swatch: "#ffb81c" },
        { value: "amber_large", label: "Amber, large heading", swatch: "#ffaf00" },
        { value: "ink", label: "Dark", swatch: "#171813" },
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
    {
      name: "layout",
      label: "Arrangement",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "beside", label: "Side by side" },
        { value: "stacked", label: "Stacked" },
      ],
      help: "Stacked puts the body under the heading, at full width.",
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "ink", label: "Dark", swatch: "#0f1115" },
        { value: "bone", label: "Light", swatch: "#f2efe9" },
      ],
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
    {
      name: "layout",
      label: "Layout",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "split", label: "Notes beside map" },
        { value: "framed", label: "Framed map and panel" },
      ],
      help: "Framed draws the map with place counts on it, and a yellow panel beside it.",
    },
    {
      name: "tone",
      label: "Background",
      kind: "select",
      group: "Framed layout",
      display: "segmented",
      options: [
        { value: "bone", label: "Cream", swatch: "#f4f1e9" },
        { value: "ink", label: "Dark", swatch: "#252723" },
      ],
    },
    {
      name: "mapCaption",
      label: "Caption on the map",
      kind: "text",
      group: "Framed layout",
      maxLength: 60,
    },
    {
      name: "clusters",
      label: "Place counts",
      kind: "repeater",
      group: "Framed layout",
      maxItems: 12,
      expand: "inline",
      itemNoun: "count",
      itemTitleField: "count",
      itemFields: [
        { name: "count", label: "Count", kind: "text", maxLength: 4 },
        { name: "x", label: "Across", kind: "slider", min: 0, max: 100, step: 1, unit: "%" },
        { name: "y", label: "Down", kind: "slider", min: 0, max: 100, step: 1, unit: "%" },
      ],
    },
    {
      name: "lead",
      label: "Lead sentence",
      kind: "textarea",
      group: "Framed layout",
      maxLength: 200,
    },
    {
      name: "leadNote",
      label: "Note under it",
      kind: "textarea",
      group: "Framed layout",
      maxLength: 200,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Collection sections                                               */
/* ------------------------------------------------------------------ */

/*
 * A collection page does not hold content — it shows records that live
 * elsewhere in the dashboard. So its one section has no copy to write:
 * every setting here is about which records appear and how they are
 * shown, and the records themselves are edited where they are managed.
 */

const LISTINGS_SEARCH: SectionDef = {
  type: "listings_search",
  label: "Listings search & map",
  description: "Every home for sale, searchable, with a map beside it.",
  scope: "collection",
  thumb: "search",
  fields: [
    {
      name: "source",
      label: "Show homes from",
      kind: "select",
      group: "Source",
      options: [{ value: "residential_listing", label: "Residential Listing" }],
      help: "New listings appear here automatically.",
    },
    {
      name: "which",
      label: "Which homes",
      kind: "select",
      group: "Source",
      display: "segmented",
      options: [
        { value: "all", label: "All" },
        { value: "new", label: "New only" },
        { value: "region", label: "By region" },
      ],
    },
    {
      name: "sort",
      label: "Default sort",
      kind: "select",
      group: "Source",
      options: [
        { value: "newest", label: "Newest" },
        { value: "price_asc", label: "Price — low to high" },
        { value: "price_desc", label: "Price — high to low" },
        { value: "beds", label: "Most bedrooms" },
      ],
    },

    {
      /*
       * Shown as chips rather than a stack of switches: there are seven of
       * them, they are all the same kind of decision, and the row of them
       * is a readable picture of the search bar the visitor will get.
       */
      name: "filters",
      label: "Search bar filters",
      kind: "chips",
      group: "Search bar filters",
      help: "Shown above the results. Click to turn one on or off.",
      options: [
        { value: "keyword", label: "Keyword" },
        { value: "region", label: "Region" },
        { value: "price", label: "Price" },
        { value: "bedrooms", label: "Bedrooms" },
        { value: "advanced", label: "More filters" },
        { value: "style", label: "Home style" },
        { value: "baths", label: "Baths" },
        { value: "tags", label: "Move tags" },
        { value: "new", label: "New listings only" },
      ],
    },
    {
      name: "perPage",
      label: "Listings per page",
      kind: "select",
      group: "Search bar filters",
      display: "segmented",
      options: [
        { value: "10", label: "10" },
        { value: "20", label: "20" },
        { value: "50", label: "50" },
      ],
    },

    {
      name: "bands",
      label: "Map price bands",
      kind: "repeater",
      group: "Map price bands",
      maxItems: 4,
      itemNoun: "band",
      itemTitleField: "label",
      expand: "inline",
      itemFields: [
        {
          name: "label",
          label: "Band name",
          kind: "text",
          group: "Band",
          maxLength: 24,
        },
        {
          name: "colour",
          label: "Pin colour",
          kind: "select",
          group: "Band",
          display: "segmented",
          options: [
            { value: "light", label: "Light", swatch: "#f1f5f9" },
            { value: "amber", label: "Amber", swatch: "#ffaf00" },
            { value: "ink", label: "Dark", swatch: "#141b2d" },
          ],
        },
        {
          name: "range",
          label: "Price range",
          kind: "text",
          group: "Band",
          placeholder: "Under $100k",
          maxLength: 24,
        },
      ],
    },
    {
      name: "showMap",
      label: "Show the map",
      kind: "toggle",
      group: "Map price bands",
      help: "Pins group together when zoomed out.",
    },

    {
      name: "showNew",
      label: 'Show "New" badge',
      kind: "toggle",
      group: "Listing cards",
      help: "For listings added in the last 14 days.",
    },
    {
      name: "showPdf",
      label: "Show PDF button",
      kind: "toggle",
      group: "Listing cards",
    },
    {
      name: "viewLabel",
      label: "View button label",
      kind: "text",
      group: "Listing cards",
      placeholder: "View",
      maxLength: 20,
    },
    {
      name: "showBulkPrint",
      label: "Show Bulk Print Listing",
      kind: "toggle",
      group: "Listing cards",
      help: "Prints every listing in the current results.",
    },
  ],
};

/**
 * The grid of homes under the search board. Same collection as the board
 * above it, shown as a wall of photographs rather than a list — which is
 * why it has no filters of its own, only a rule for which homes to pull.
 */
const FEATURED_HOMES: SectionDef = {
  type: "featured_homes",
  label: "Featured homes",
  description: "A wall of homes from the listings, three across.",
  scope: "collection",
  thumb: "grid",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      maxLength: 32,
      placeholder: "FEATURED HOMES",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 60,
      placeholder: "Ready For Delivery To Your Land",
    },
    {
      name: "which",
      label: "Which homes",
      kind: "select",
      group: "Source",
      display: "segmented",
      options: [
        { value: "featured", label: "Featured" },
        { value: "new", label: "Newest" },
        { value: "all", label: "All" },
      ],
      help: "New listings appear here automatically.",
    },
    {
      name: "count",
      label: "How many",
      kind: "select",
      group: "Source",
      display: "segmented",
      options: [
        { value: "3", label: "3" },
        { value: "6", label: "6" },
        { value: "9", label: "9" },
      ],
    },
    {
      name: "showNew",
      label: 'Show "New" badge',
      kind: "toggle",
      group: "Cards",
      help: "For listings added in the last 14 days.",
    },
    {
      name: "showRef",
      label: "Show reference number",
      kind: "toggle",
      group: "Cards",
    },
    {
      name: "buttonLabel",
      label: "Link label",
      kind: "text",
      group: "Cards",
      maxLength: 24,
      placeholder: "VIEW HOME",
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "bone", label: "Light", swatch: "#f2efe9" },
        { value: "white", label: "White", swatch: "#ffffff" },
        { value: "ink", label: "Dark", swatch: "#0f1115" },
      ],
    },
  ],
};

const PROJECT_GRID: SectionDef = {
  type: "project_grid",
  label: "Project grid",
  description: "Every project in the portfolio, filtered by industry.",
  scope: "collection",
  thumb: "grid",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "PROVEN ON THE JOB",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 80,
      help: "Left out, the band starts straight at the cards — which is how the Portfolio page has it, where the hero carries the heading.",
    },
    {
      name: "noteLabel",
      label: "Label beside the note",
      kind: "text",
      group: "Content",
      placeholder: "Also trusted with",
    },
    {
      name: "note",
      label: "Other clients",
      kind: "textarea",
      group: "Content",
      help: "A run of further project names under the cards, separated by | as the drawings have them.",
    },
    {
      name: "source",
      label: "Show items from",
      kind: "select",
      group: "Source",
      options: [{ value: "industrial_portfolio", label: "Industrial Portfolio" }],
      help: "New projects appear here automatically.",
    },
    {
      name: "which",
      label: "Which projects",
      kind: "select",
      group: "Source",
      display: "segmented",
      options: [
        /* The group heading already says "Which projects", so the options
           do not repeat the noun — at this width it only truncates them. */
        { value: "all", label: "All" },
        { value: "featured", label: "Featured" },
        { value: "picked", label: "Chosen" },
      ],
    },
    {
      name: "projects",
      label: "Chosen projects",
      kind: "portfolio",
      group: "Source",
      maxItems: 12,
      itemNoun: "project",
      addLabel: "Select projects",
      showWhen: { field: "which", equals: "picked" },
    },
    {
      name: "sort",
      label: "Sort by",
      kind: "select",
      group: "Source",
      options: [
        /* "As arranged" is the order number each project carries in the
           admin list. A portfolio usually has an order its owner chose
           — the biggest job first — and no date or weight gives it. */
        { value: "order", label: "As arranged" },
        { value: "newest", label: "Newest first" },
        { value: "oldest", label: "Oldest first" },
        { value: "weight", label: "Heaviest first" },
        { value: "az", label: "A to Z" },
      ],
    },

    {
      name: "showIndustry",
      label: "Show industry filter",
      kind: "toggle",
      group: "Filters",
      help: "The buttons come from the sectors used in the portfolio.",
    },
    {
      name: "filterLabel",
      label: "Filter label",
      kind: "text",
      group: "Filters",
      placeholder: "FILTER BY",
      maxLength: 24,
      showWhen: { field: "showIndustry", equals: true, whenUnset: true },
    },
    {
      name: "showAll",
      label: 'Show "All Projects" option',
      kind: "toggle",
      group: "Filters",
      showWhen: { field: "showIndustry", equals: true, whenUnset: true },
    },

    {
      name: "layout",
      label: "Layout",
      kind: "select",
      group: "Cards",
      display: "segmented",
      options: [
        { value: "list", label: "List" },
        { value: "two", label: "2 columns" },
        { value: "three", label: "3 columns" },
      ],
    },
    {
      name: "perPage",
      label: "Projects per page",
      kind: "select",
      group: "Cards",
      options: [
        { value: "6", label: "6" },
        { value: "9", label: "9" },
        { value: "12", label: "12" },
        { value: "all", label: "Show all" },
      ],
    },
    {
      name: "showSolution",
      label: "Show solution text",
      kind: "toggle",
      group: "Cards",
    },
    {
      name: "linkText",
      label: "Link text",
      kind: "text",
      group: "Cards",
      placeholder: "READ MORE",
      maxLength: 24,
    },

    {
      name: "emptyMessage",
      label: "Message when no projects match",
      kind: "text",
      group: "Empty state",
      placeholder: "No projects in this industry yet.",
      maxLength: 80,
      collapsedByDefault: true,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */

const FORM_FIELD_TYPES = [
  { value: "short", label: "Short text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "dropdown", label: "Dropdown" },
  { value: "checkboxes", label: "Checkboxes" },
  { value: "long", label: "Long text" },
  { value: "file", label: "File upload" },
];

const CONTACT_FORM: SectionDef = {
  type: "contact_form",
  label: "Contact form",
  description: "Fields a visitor fills in, and where the answers go.",
  scope: "template",
  category: "Calls to action",
  thumb: "form",
  /*
   * Three jobs, three tabs. What the form asks, where the answers land and
   * how it looks are edited at different times by different people, and a
   * single scroll would bury the one that matters least often — which is
   * the routing, and also the one that silently loses enquiries.
   */
  tabs: [
    { id: "fields", label: "Fields" },
    { id: "submissions", label: "Submissions" },
    { id: "style", label: "Style" },
  ],
  fields: [
    { name: "eyebrow", label: "Eyebrow", kind: "text", group: "Content", tab: "fields" },
    {
      name: "heading",
      label: "Heading",
      kind: "text",
      group: "Content",
      tab: "fields",
      maxLength: 60,
    },
    {
      name: "intro",
      label: "Intro",
      kind: "textarea",
      group: "Content",
      tab: "fields",
      maxLength: 200,
    },

    {
      name: "formFields",
      label: "Form fields",
      kind: "repeater",
      group: "Form fields",
      tab: "fields",
      maxItems: 12,
      itemNoun: "field",
      itemTitleField: "label",
      expand: "inline",
      addLabel: "Add field",
      itemFields: [
        {
          name: "type",
          label: "Field type",
          kind: "select",
          group: "Field",
          options: FORM_FIELD_TYPES,
        },
        { name: "label", label: "Label", kind: "text", group: "Field", maxLength: 40 },
        {
          name: "placeholder",
          label: "Grey text in the field",
          kind: "text",
          group: "Field",
          maxLength: 80,
          help: "What the field shows before anyone types in it. Worth setting where the label alone leaves a question, such as whether to include the country code.",
        },
        {
          name: "options",
          label: "Options",
          kind: "repeater",
          group: "Field",
          itemNoun: "option",
          itemTitleField: "label",
          expand: "inline",
          showWhen: { field: "type", equals: ["dropdown", "checkboxes"] },
          itemFields: [
            { name: "label", label: "Option", kind: "text", group: "Option" },
          ],
        },
        {
          name: "width",
          label: "Width",
          kind: "select",
          group: "Field",
          display: "segmented",
          options: [
            { value: "half", label: "Half width" },
            { value: "full", label: "Full width" },
          ],
        },
        { name: "required", label: "Required", kind: "toggle", group: "Field" },
      ],
    },

    {
      name: "submitLabel",
      label: "Button label",
      kind: "text",
      group: "Submit button",
      tab: "fields",
      placeholder: "Send Message",
      maxLength: 24,
    },

    {
      name: "delivery",
      label: "Delivery",
      kind: "select",
      group: "Send submissions to",
      tab: "submissions",
      display: "segmented",
      options: [
        { value: "one", label: "One inbox" },
        { value: "route", label: "Route by answer" },
      ],
    },
    {
      name: "inbox",
      label: "Inbox",
      kind: "email",
      group: "Send submissions to",
      tab: "submissions",
      placeholder: "enquiries@nickelbros.com",
      showWhen: { field: "delivery", equals: "one", whenUnset: true },
    },
    {
      name: "routeField",
      label: "Route by field",
      kind: "text",
      group: "Send submissions to",
      tab: "submissions",
      placeholder: "Region",
      showWhen: { field: "delivery", equals: "route" },
      help: "The label of the dropdown whose answer decides the inbox.",
    },
    {
      name: "routes",
      label: "Where each answer goes",
      kind: "repeater",
      group: "Send submissions to",
      tab: "submissions",
      itemNoun: "route",
      itemTitleField: "answer",
      expand: "inline",
      addLabel: "Add a route",
      showWhen: { field: "delivery", equals: "route" },
      itemFields: [
        { name: "answer", label: "Answer", kind: "text", group: "Route" },
        { name: "email", label: "Send to", kind: "email", group: "Route" },
      ],
    },
    {
      name: "alwaysCopy",
      label: "Always copy",
      kind: "email",
      group: "Send submissions to",
      tab: "submissions",
      placeholder: "enquiries@nickelbros.com",
      help: "Gets every submission, whichever answer is chosen.",
    },

    {
      name: "then",
      label: "Then",
      kind: "select",
      group: "After someone submits",
      tab: "submissions",
      display: "segmented",
      options: [
        { value: "message", label: "Show a message" },
        { value: "page", label: "Go to a page" },
      ],
    },
    {
      name: "successMessage",
      label: "Success message",
      kind: "textarea",
      group: "After someone submits",
      tab: "submissions",
      maxLength: 200,
      showWhen: { field: "then", equals: "message", whenUnset: true },
    },
    {
      name: "successPage",
      label: "Thank-you page",
      kind: "page",
      group: "After someone submits",
      tab: "submissions",
      showWhen: { field: "then", equals: "page" },
    },
    {
      name: "autoReply",
      label: "Email the visitor a copy",
      kind: "toggle",
      group: "After someone submits",
      tab: "submissions",
      help: "Sends a short auto-reply from the inbox above.",
    },

    {
      name: "spamProtection",
      label: "Spam protection",
      kind: "toggle",
      group: "Spam & storage",
      tab: "submissions",
      help: "Invisible check, with no puzzle for visitors.",
    },
    {
      name: "saveSubmissions",
      label: "Save submissions in the dashboard",
      kind: "toggle",
      group: "Spam & storage",
      tab: "submissions",
      help: "Visible under Management › Form Submissions.",
    },

    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      tab: "style",
      display: "segmented",
      options: [
        { value: "light", label: "Light", swatch: "#e9edf1" },
        { value: "ink", label: "Dark", swatch: "#141b2d" },
        { value: "amber", label: "Yellow", swatch: "#ffaf00" },
        { value: "cream", label: "Cream", swatch: "#f4f1e9" },
      ],
    },
    {
      name: "columns",
      label: "Layout",
      kind: "select",
      group: "Style",
      tab: "style",
      display: "segmented",
      options: [
        { value: "split", label: "Text beside form" },
        { value: "stacked", label: "Stacked" },
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Item template sections                                              */
/* ------------------------------------------------------------------ */

/*
 * One page design, used by every record of a collection.
 *
 * Two kinds of field live side by side here, and the difference matters
 * more than anything else on the screen: a `linked` field is filled in by
 * the record and is read-only, because the place to change it is the
 * record; everything else is written once and appears on all of them.
 * Grouping them apart, and naming the groups after that difference, is
 * what stops an admin editing one project and changing a hundred.
 */

const PROJECT_HERO: SectionDef = {
  type: "project_hero",
  label: "Hero",
  description: "The project's cover photo, title and client line.",
  scope: "item",
  thumb: "hero",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "linked",
      group: "Content from the project",
      linkedFrom: "Sector",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "linked",
      group: "Content from the project",
      linkedFrom: "Project title",
    },
    {
      name: "detailsLine",
      label: "Details line",
      kind: "linked",
      group: "Content from the project",
      linkedFrom: "Client · Location · Years",
    },
    {
      name: "backgroundImage",
      label: "Background image",
      kind: "linked",
      group: "Content from the project",
      linkedFrom: "Cover image",
    },
    {
      name: "overlay",
      label: "Image overlay",
      kind: "slider",
      group: "Layout (all project pages)",
      min: 0,
      max: 80,
      step: 5,
      unit: "%",
    },
    {
      name: "showSector",
      label: "Show sector",
      kind: "toggle",
      group: "Layout (all project pages)",
    },
    {
      name: "showDetails",
      label: "Show client, location and years",
      kind: "toggle",
      group: "Layout (all project pages)",
    },
  ],
};

const PROJECT_OVERVIEW: SectionDef = {
  type: "project_overview",
  label: "Project overview",
  description: "The headline and the paragraph that open the story.",
  scope: "item",
  thumb: "split",
  fields: [
    {
      name: "heading",
      label: "Headline",
      kind: "linked",
      group: "Content from the project",
      linkedFrom: "Subtext",
    },
    {
      name: "body",
      label: "Paragraph",
      kind: "linked",
      group: "Content from the project",
      linkedFrom: "Project description",
    },
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Layout (all project pages)",
      placeholder: "Project Overview",
      maxLength: 40,
    },
  ],
};

const PROJECT_CHALLENGE: SectionDef = {
  type: "project_challenge",
  label: "Challenge & Solution",
  description: "The two cards that carry the story of the move.",
  scope: "item",
  thumb: "split",
  fields: [
    {
      name: "challenge",
      label: "Challenge text",
      kind: "linked",
      group: "Content from the project",
      linkedFrom: "Challenge",
    },
    {
      name: "solution",
      label: "Solution text",
      kind: "linked",
      group: "Content from the project",
      linkedFrom: "Solution",
    },
    {
      name: "challengeLabel",
      label: "Challenge heading",
      kind: "text",
      group: "Layout (all project pages)",
      placeholder: "The Challenge",
      maxLength: 40,
    },
    {
      name: "solutionLabel",
      label: "Solution heading",
      kind: "text",
      group: "Layout (all project pages)",
      placeholder: "The Solution",
      maxLength: 40,
    },
    {
      /* The drawing puts the numbers directly under the pair, inside
         the same band. Off, and the Project stats section can carry
         them instead for a template that wants them somewhere else. */
      name: "showFigures",
      label: "Show the numbers under the cards",
      kind: "toggle",
      group: "Layout (all project pages)",
    },
  ],
};

const PROJECT_STATS: SectionDef = {
  type: "project_stats",
  label: "Project stats",
  description: "The numbers band under the challenge and solution.",
  scope: "item",
  thumb: "stats",
  fields: [
    {
      name: "stats",
      label: "Stats",
      kind: "linked",
      group: "Content from the project",
      linkedFrom: "Project stats",
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Layout (all project pages)",
      display: "segmented",
      options: [
        { value: "ink", label: "Dark", swatch: "#141b2d" },
        { value: "amber", label: "Yellow", swatch: "#ffaf00" },
      ],
    },
  ],
};

const PROJECT_GALLERY: SectionDef = {
  type: "project_gallery",
  label: "Photo gallery",
  description: "Every photo attached to the project.",
  scope: "item",
  thumb: "gallery",
  fields: [
    {
      name: "photos",
      label: "Photos",
      kind: "linked",
      group: "Content from the project",
      linkedFrom: "Gallery",
    },
    {
      name: "columns",
      label: "Photos per row",
      kind: "select",
      group: "Layout (all project pages)",
      display: "segmented",
      options: [
        { value: "two", label: "2" },
        { value: "three", label: "3" },
      ],
    },
    {
      name: "showArrows",
      label: "Arrows beside the photos",
      kind: "toggle",
      group: "Layout (all project pages)",
      help: "They appear only when there are more photos than fit on one row, and the page has been setting this without anywhere to say so.",
    },
  ],
};

const HOME_SUMMARY: SectionDef = {
  type: "home_summary",
  label: "Gallery & summary",
  description: "The photo wall, the asking price and the details grid.",
  scope: "item",
  thumb: "gallery",
  fields: [
    {
      name: "photos",
      label: "Photos",
      kind: "linked",
      group: "From the listing",
      linkedFrom: "Gallery",
    },
    {
      name: "title",
      label: "Title",
      kind: "linked",
      group: "From the listing",
      linkedFrom: "Listing name",
    },
    {
      name: "price",
      label: "Price",
      kind: "linked",
      group: "From the listing",
      linkedFrom: "Price",
    },
    {
      name: "details",
      label: "Details grid",
      kind: "linked",
      group: "From the listing",
      linkedFrom: "Listing details",
    },
    {
      name: "priceNote",
      label: "Price note",
      kind: "textarea",
      group: "Same on every home",
      maxLength: 200,
      help: "Shown under the price on every listing.",
    },
    {
      name: "mainButton",
      label: "Main button",
      kind: "link",
      group: "Same on every home",
      help: "Links to the Purchase Offer form, with the home pre-filled.",
    },
    {
      name: "showPrint",
      label: "Show Print Listing",
      kind: "toggle",
      group: "Same on every home",
    },
    {
      name: "showContact",
      label: "Show Contact Us link",
      kind: "toggle",
      group: "Same on every home",
    },
    {
      name: "contact",
      label: "Contact Us link",
      kind: "link",
      group: "Same on every home",
    },
  ],
};

const HOME_VIDEO: SectionDef = {
  type: "home_video",
  label: "House video",
  description: "The walkthrough video, where a listing has one.",
  scope: "item",
  thumb: "hero",
  fields: [
    {
      name: "video",
      label: "Video",
      kind: "linked",
      group: "From the listing",
      linkedFrom: "Video link",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "text",
      group: "Same on every home",
      placeholder: "House Video",
      maxLength: 40,
    },
    {
      name: "hideWhenEmpty",
      label: "Hide on homes with no video",
      kind: "toggle",
      group: "Same on every home",
    },
  ],
};

const HOME_ABOUT: SectionDef = {
  type: "home_about",
  label: "About the Home",
  description: "The listing's written description and its spec sheet.",
  scope: "item",
  thumb: "richtext",
  fields: [
    {
      name: "body",
      label: "Description",
      kind: "linked",
      group: "From the listing",
      linkedFrom: "Description",
    },
    {
      name: "specs",
      label: "Spec sheet",
      kind: "linked",
      group: "From the listing",
      linkedFrom: "Specs",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "text",
      group: "Same on every home",
      placeholder: "About the Home",
      maxLength: 40,
    },
    {
      name: "eyebrow",
      label: "Small heading above",
      kind: "text",
      group: "Same on every home",
      placeholder: "The Home",
      maxLength: 30,
    },
    {
      name: "floorNote",
      label: "Floor plan note",
      kind: "textarea",
      group: "Same on every home",
      maxLength: 240,
      help: "The dark bar under the details grid. Leave empty to hide it.",
    },
  ],
};

const HOME_LOCATION: SectionDef = {
  type: "home_location",
  label: "Home Location",
  description: "Where the house stands today, on a map.",
  scope: "item",
  thumb: "map",
  fields: [
    {
      name: "location",
      label: "Location",
      kind: "linked",
      group: "From the listing",
      linkedFrom: "Current location",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "text",
      group: "Same on every home",
      placeholder: "Home Location",
      maxLength: 40,
    },
    {
      name: "showMap",
      label: "Show the map",
      kind: "toggle",
      group: "Same on every home",
    },
    {
      name: "eyebrow",
      label: "Small heading above",
      kind: "text",
      group: "Same on every home",
      maxLength: 30,
    },
    {
      name: "directionsLabel",
      label: "Directions button",
      kind: "text",
      group: "Same on every home",
      placeholder: "Get Directions",
      maxLength: 30,
    },
  ],
};

const HOME_CTA: SectionDef = {
  type: "home_cta",
  label: "Buying This Home",
  description: "Photo beside a yellow panel with two buttons.",
  scope: "item",
  thumb: "cta",
  fields: [
    { name: "eyebrow", label: "Small heading", kind: "text", group: "Content", maxLength: 30 },
    { name: "heading", label: "Heading", kind: "textarea", group: "Content", maxLength: 60 },
    { name: "body", label: "Text", kind: "textarea", group: "Content", maxLength: 240 },
    { name: "image", label: "Photo", kind: "image", group: "Content" },
    { name: "primary", label: "First button", kind: "link", group: "Buttons" },
    { name: "secondary", label: "Second button", kind: "link", group: "Buttons" },
  ],
};

/*
 * The CTA at the foot of every item page.
 *
 * A near-twin of the ordinary CTA banner, and deliberately not the same
 * section: the one thing it adds — handing the record's name to the form
 * it links to — has nothing to answer on a page that is not an item.
 */
const ITEM_CTA: SectionDef = {
  type: "item_cta",
  label: "Get Started CTA",
  description: "Closing band with one button into an enquiry form.",
  scope: "item",
  thumb: "cta",
  reuses: "cta_banner",
  fields: [
    { name: "eyebrow", label: "Eyebrow", kind: "text", group: "Content" },
    {
      name: "heading",
      label: "Heading",
      kind: "text",
      group: "Content",
      maxLength: 60,
    },
    {
      name: "subtext",
      label: "Subtext",
      kind: "text",
      group: "Content",
      placeholder: "Optional",
      maxLength: 120,
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
      maxLength: 30,
    },
    /* buttonLink, not buttonAction: this is the key the banner reads,
       and while the editor wrote the other one the link it set did
       nothing at all. */
    { name: "buttonLink", label: "Link to", kind: "page", group: "Button" },
    {
      name: "prefill",
      label: "Pre-fill the name in the form",
      kind: "toggle",
      group: "Button",
      help: "The enquiry form shows which page the visitor came from.",
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "amber", label: "Yellow", swatch: "#ffaf00" },
        { value: "ink", label: "Dark", swatch: "#141b2d" },
      ],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Home page                                                           */
/*                                                                     */
/* Built from the 2026 home page design, but none of them know they    */
/* are on the home page: each is an ordinary section the Add section   */
/* library offers, so the same timeline, the same FAQ and the same     */
/* newsletter band can be dropped on any other page.                   */
/* ------------------------------------------------------------------ */

/** The two halves of the business, as the site asks a visitor to choose. */
export const BUSINESS_SIDES = [
  { value: "industrial", label: "Industrial" },
  { value: "residential", label: "Residential" },
];

const HERO_GATEWAY: SectionDef = {
  type: "hero_gateway",
  label: "Gateway hero",
  description: "Photo, one headline, and a way into each side of the business.",
  scope: "template",
  category: "Hero & banners",
  thumb: "gateway",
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
      maxLength: 40,
      placeholder: "RESIDENTIAL DIVISION",
      help: "Set in amber after a short rule. Leave empty for none.",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 90,
      help: "A new line in the box is a new line on the page.",
    },
    {
      name: "size",
      label: "Height",
      kind: "select",
      group: "Background",
      display: "segmented",
      options: [
        { value: "full", label: "Full screen" },
        { value: "banner", label: "Banner" },
        { value: "service", label: "Service page" },
        { value: "service_short", label: "Service page, short" },
        { value: "project", label: "Project page" },
        { value: "tall", label: "Winners page" },
        { value: "resource", label: "Developer Resources page" },
        { value: "statement", label: "Resources page" },
        { value: "statement_wide", label: "Service page, wide" },
      ],
      help: "A banner is a page's own opening, about two-thirds of a screen, with the sentence under the heading. A service page opening is a little shorter, with a rule and one line of text under the heading.",
    },
    {
      name: "leadWidth",
      label: "Sentence width",
      kind: "slider",
      group: "Content",
      min: 0,
      max: 900,
      step: 1,
      unit: "px",
      help: "The width the drawing gives the sentence under the rule. At zero it takes the width the opening's style sets — 445 on a Resources page, 528 on a service page. Only those two openings read it.",
    },
    {
      name: "headingSize",
      label: "Heading size",
      kind: "select",
      group: "Content",
      display: "segmented",
      options: [
        { value: "large", label: "Large" },
        { value: "medium", label: "Medium" },
      ],
      help: "Large is the front door; Medium is a division's own page.",
    },
    {
      name: "body",
      label: "Line beside the buttons",
      kind: "textarea",
      group: "Content",
      maxLength: 120,
      help: "A short sentence under a rule, with the buttons beside it. Leave empty and the buttons stand alone.",
    },
    {
      name: "links",
      label: "Buttons",
      kind: "repeater",
      group: "Buttons",
      maxItems: 3,
      itemNoun: "button",
      itemTitleField: "label",
      expand: "inline",
      itemFields: [
        {
          name: "label",
          label: "Label",
          kind: "text",
          group: "Button",
          maxLength: 24,
        },
        { name: "action", label: "Links to", kind: "link", group: "Button" },
        {
          name: "tone",
          label: "Style",
          kind: "select",
          group: "Button",
          display: "segmented",
          options: [
            { value: "amber", label: "Solid" },
            { value: "outline", label: "Outline" },
          ],
        },
      ],
    },
    {
      name: "noteHighlight",
      label: "Promise",
      kind: "text",
      group: "Corner note",
      maxLength: 48,
      placeholder: "Safety. Precision. Integrity.",
      help: "Set in amber, in the bottom corner of the photo.",
    },
    {
      name: "noteTail",
      label: "After it",
      kind: "text",
      group: "Corner note",
      maxLength: 32,
      placeholder: "Since 1956",
    },
  ],
};

const STORY_TIMELINE: SectionDef = {
  type: "story_timeline",
  label: "Story timeline",
  description: "Dated milestones in a row, each with a photo.",
  scope: "template",
  category: "Cards & lists",
  thumb: "timeline",
  fields: [
    {
      name: "heading",
      label: "Heading",
      kind: "text",
      group: "Content",
      maxLength: 40,
      help: "Leave empty, with no button, to run the row straight on from a heading above it.",
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Content",
      maxLength: 24,
    },
    {
      name: "buttonAction",
      label: "Button action",
      kind: "link",
      group: "Content",
    },
    {
      name: "milestones",
      label: "Milestones",
      kind: "repeater",
      group: "Milestones",
      maxItems: 12,
      itemNoun: "milestone",
      itemTitleField: "year",
      itemFields: [
        { name: "image", label: "Photo", kind: "image", group: "Milestone" },
        {
          name: "year",
          label: "Year",
          kind: "text",
          group: "Milestone",
          maxLength: 12,
          help: "Or a word, where there is no single year — Today.",
        },
        {
          name: "title",
          label: "Title",
          kind: "text",
          group: "Milestone",
          maxLength: 60,
        },
        {
          name: "body",
          label: "Story",
          kind: "textarea",
          group: "Milestone",
          maxLength: 240,
        },
      ],
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "ink", label: "Dark", swatch: "#0f1115" },
        { value: "bone", label: "Light", swatch: "#f2efe9" },
      ],
    },
  ],
};

const DUO_PANELS: SectionDef = {
  type: "duo_panels",
  label: "Split panels",
  description:
    "Two or three photo panels, each a door into one part of the site. Pointing at one turns it amber and shows the way in.",
  scope: "template",
  category: "Hero & banners",
  thumb: "duo",
  fields: [
    {
      name: "panels",
      label: "Panels",
      kind: "repeater",
      group: "Panels",
      maxItems: 3,
      itemNoun: "panel",
      itemTitleField: "title",
      itemFields: [
        {
          name: "image",
          label: "Photo",
          kind: "image",
          group: "Panel",
          help: "What the panel is until someone points at it.",
        },
        {
          name: "title",
          label: "Title",
          kind: "text",
          group: "Panel",
          maxLength: 32,
        },
        {
          name: "body",
          label: "Line under it",
          kind: "textarea",
          group: "Panel",
          maxLength: 120,
        },
        {
          name: "hoverHeading",
          label: "On hover, instead",
          kind: "textarea",
          group: "On hover",
          maxLength: 120,
          help: "Replaces the line above when someone points at the panel. Leave both empty and the panel simply stays as it is.",
        },
        {
          name: "hoverBody",
          label: "Small line under that",
          kind: "text",
          group: "On hover",
          maxLength: 60,
        },
        {
          name: "buttonLabel",
          label: "Button label",
          kind: "text",
          group: "On hover",
          maxLength: 28,
        },
        { name: "action", label: "Links to", kind: "link", group: "On hover" },
      ],
    },
    {
      name: "height",
      label: "Height",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "short", label: "Short" },
        { value: "tall", label: "Tall" },
      ],
    },
  ],
};

const TESTIMONIALS: SectionDef = {
  type: "testimonials",
  label: "Testimonials",
  description: "What clients said, one quote at a time.",
  scope: "template",
  category: "Logos & proof",
  thumb: "quote",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "TESTIMONIALS",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 60,
    },
    {
      name: "showSides",
      label: "Split by side of the business",
      kind: "toggle",
      group: "Content",
      help: "Shows the Industrial / Residential switch above the quotes.",
    },
    {
      name: "quotes",
      label: "Quotes",
      kind: "repeater",
      group: "Quotes",
      maxItems: 16,
      itemNoun: "quote",
      itemTitleField: "attribution",
      itemFields: [
        {
          name: "quote",
          label: "Quote",
          kind: "textarea",
          group: "Quote",
          maxLength: 320,
        },
        {
          name: "attribution",
          label: "Who said it",
          kind: "text",
          group: "Quote",
          maxLength: 80,
          help: "A role and a place reads truer than a full name.",
        },
        {
          name: "side",
          label: "Side",
          kind: "select",
          group: "Quote",
          display: "segmented",
          options: BUSINESS_SIDES,
        },
      ],
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "bone", label: "Cream", swatch: "#f2efe9" },
        { value: "white", label: "White", swatch: "#ffffff" },
        { value: "ink", label: "Dark", swatch: "#0f1115" },
      ],
    },
  ],
};

const PHOTO_ROW: SectionDef = {
  type: "photo_row",
  label: "Photo row",
  description: "Wide photographs side by side, scrolled through.",
  scope: "template",
  category: "Text & image",
  thumb: "carousel",
  fields: [
    {
      name: "photos",
      label: "Photos",
      kind: "repeater",
      group: "Photos",
      maxItems: 16,
      itemNoun: "photo",
      itemTitleField: "caption",
      itemFields: [
        { name: "image", label: "Photo", kind: "image", group: "Photo" },
        {
          name: "caption",
          label: "Caption",
          kind: "text",
          group: "Photo",
          maxLength: 80,
        },
      ],
    },
    {
      name: "showArrows",
      label: "Show arrows",
      kind: "toggle",
      group: "Style",
      help: "The row scrolls either way; the arrows say so.",
    },
    {
      name: "layout",
      label: "Layout",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "edge", label: "Edge to edge" },
        { value: "framed", label: "Framed" },
        { value: "pair", label: "Two across" },
      ],
      help: "Edge to edge runs the photographs into the sides of the page. Framed starts them at the page margin, with more air between. Two across fills the width with a pair, and the arrows bring the rest.",
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "bone", label: "Cream", swatch: "#f2efe9" },
        { value: "white", label: "White", swatch: "#ffffff" },
        { value: "ink", label: "Dark", swatch: "#0f1115" },
      ],
    },
  ],
};

const FAQ_ACCORDION: SectionDef = {
  type: "faq_accordion",
  label: "FAQ accordion",
  description: "Questions that open to show the answer.",
  scope: "template",
  category: "Cards & lists",
  thumb: "faq",
  fields: [
    {
      name: "layout",
      label: "Layout",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "standard", label: "Standard" },
        { value: "residential", label: "Residential" },
        { value: "resource", label: "Resources page" },
      ],
      help: "Residential sets the heading in a wide column that stays in view beside the questions, on white, with no button. Resources page gives the heading a wider column still, for a heading that is a sentence.",
    },
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "GOOD TO KNOW",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 60,
    },
    {
      name: "showSides",
      label: "Split by side of the business",
      kind: "toggle",
      group: "Content",
      help: "Shows the Industrial / Residential switch beside the questions.",
    },
    {
      name: "questions",
      label: "Questions",
      kind: "repeater",
      group: "Questions",
      maxItems: 24,
      itemNoun: "question",
      itemTitleField: "question",
      itemFields: [
        {
          name: "question",
          label: "Question",
          kind: "text",
          group: "Question",
          maxLength: 120,
        },
        {
          name: "answer",
          label: "Answer",
          kind: "textarea",
          group: "Question",
          maxLength: 600,
          help: "To point at another page from inside a sentence, write it as [Health & Safety](/industrial/health-and-safety).",
        },
        {
          name: "side",
          label: "Side",
          kind: "select",
          group: "Question",
          display: "segmented",
          options: BUSINESS_SIDES,
        },
      ],
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
      maxLength: 32,
    },
    {
      name: "buttonAction",
      label: "Button action",
      kind: "link",
      group: "Button",
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "bone", label: "Cream", swatch: "#f2efe9" },
        { value: "white", label: "White", swatch: "#ffffff" },
        { value: "ink", label: "Dark", swatch: "#0f1115" },
      ],
    },
  ],
};

const NEWSLETTER: SectionDef = {
  type: "newsletter",
  label: "Newsletter band",
  description: "A heading and one email box, across the full width.",
  scope: "template",
  category: "Calls to action",
  thumb: "mail",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "NEWSLETTER",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 60,
    },
    {
      name: "body",
      label: "Body",
      kind: "textarea",
      group: "Content",
      maxLength: 220,
    },
    {
      name: "placeholder",
      label: "Box label",
      kind: "text",
      group: "Sign-up",
      maxLength: 32,
      placeholder: "Email address",
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Sign-up",
      maxLength: 24,
      placeholder: "Subscribe",
    },
    {
      name: "inbox",
      label: "Send sign-ups to",
      kind: "email",
      group: "Sign-up",
      placeholder: "marketing@nickelbros.com",
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "amber", label: "Yellow", swatch: "#ffaf00" },
        { value: "ink", label: "Dark", swatch: "#0f1115" },
        { value: "bone", label: "Light", swatch: "#f2efe9" },
      ],
    },
  ],
};

/**
 * The Residential home page's own sections.
 *
 * Each is here because the drawing has a layout nothing above draws: story
 * cards beside a heading, a search bar over a map, photo cards that each open
 * a service, and a story told in numbered steps over a rail of photographs.
 */
const NEWS_RAIL: SectionDef = {
  type: "news_rail",
  label: "News rail",
  description: "A heading beside large story cards, moved with arrows.",
  scope: "template",
  category: "Cards & lists",
  thumb: "carousel",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "IN THE NEWS",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 60,
    },
    {
      name: "items",
      label: "Stories",
      kind: "repeater",
      group: "Stories",
      maxItems: 12,
      itemNoun: "story",
      itemTitleField: "title",
      itemFields: [
        { name: "image", label: "Photo", kind: "image", group: "Story" },
        {
          name: "title",
          label: "Headline",
          kind: "text",
          group: "Story",
          maxLength: 90,
        },
        {
          name: "linkLabel",
          label: "Link text",
          kind: "text",
          group: "Story",
          maxLength: 24,
          placeholder: "Read More",
        },
        { name: "action", label: "Links to", kind: "link", group: "Story" },
      ],
    },
  ],
};

const HOMES_FINDER: SectionDef = {
  type: "homes_finder",
  label: "Find a home",
  description:
    "A search bar over a map of where homes are, and the moves worth showing beneath it.",
  scope: "template",
  category: "Cards & lists",
  thumb: "search",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "AVAILABLE HOMES",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 70,
    },
    {
      name: "subheading",
      label: "Line under it",
      kind: "textarea",
      group: "Content",
      maxLength: 140,
    },
    {
      name: "keywordLabel",
      label: "Keyword box label",
      kind: "text",
      group: "Search bar",
      maxLength: 32,
      placeholder: "Type keyword",
    },
    {
      name: "filters",
      label: "Filters",
      kind: "chips",
      group: "Search bar",
      help: "Click to turn one on or off.",
      options: [
        { value: "region", label: "Region" },
        { value: "price", label: "Price" },
        { value: "bedrooms", label: "Bedrooms" },
        { value: "advanced", label: "Advanced filter" },
      ],
    },
    {
      name: "searchLabel",
      label: "Button label",
      kind: "text",
      group: "Search bar",
      maxLength: 24,
      placeholder: "Search",
    },
    {
      name: "searchAction",
      label: "Search opens",
      kind: "link",
      group: "Search bar",
    },
    {
      name: "mapImage",
      label: "Map picture",
      kind: "image",
      group: "Map",
      help: "A picture of the map, cropped to fill the band.",
    },
    {
      name: "mapCaption",
      label: "Caption on the map",
      kind: "text",
      group: "Map",
      maxLength: 80,
    },
    {
      name: "clusters",
      label: "Home counts on the map",
      kind: "repeater",
      group: "Map",
      maxItems: 8,
      itemNoun: "count",
      itemTitleField: "count",
      expand: "inline",
      itemFields: [
        { name: "count", label: "Homes", kind: "text", maxLength: 4 },
        {
          name: "x",
          label: "Across",
          kind: "slider",
          min: 0,
          max: 100,
          step: 1,
          unit: "%",
        },
        {
          name: "y",
          label: "Down",
          kind: "slider",
          min: 0,
          max: 100,
          step: 1,
          unit: "%",
        },
      ],
    },
    {
      name: "featuredLabel",
      label: "Label above the moves",
      kind: "text",
      group: "Featured moves",
      maxLength: 40,
      placeholder: "FEATURED MOVES",
    },
    {
      name: "featured",
      label: "Moves",
      kind: "repeater",
      group: "Featured moves",
      maxItems: 3,
      itemNoun: "move",
      itemTitleField: "title",
      itemFields: [
        { name: "image", label: "Photo", kind: "image", group: "Move" },
        {
          name: "title",
          label: "Title",
          kind: "text",
          group: "Move",
          maxLength: 60,
        },
        {
          name: "linkLabel",
          label: "Link text",
          kind: "text",
          group: "Move",
          maxLength: 24,
          placeholder: "Learn more",
        },
        { name: "action", label: "Links to", kind: "link", group: "Move" },
      ],
    },
  ],
};

const SERVICE_CARDS: SectionDef = {
  type: "service_cards",
  label: "Service cards",
  description: "Photo cards in two columns, each one a way into a service.",
  scope: "template",
  category: "Cards & lists",
  thumb: "grid",
  fields: [
    {
      name: "style",
      label: "Card style",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "service", label: "Service" },
        { value: "story", label: "Story" },
        { value: "steps", label: "Steps" },
      ],
      help: "Story cards are taller, with a bigger title, and carry no link. Steps are photo cards with a cream panel under each, for a how-it-works run.",
    },
    {
      name: "tone",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "white", label: "White", swatch: "#ffffff" },
        { value: "ink", label: "Dark", swatch: "#181a16" },
      ],
    },
    {
      name: "columns",
      label: "Cards across",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "two", label: "Two" },
        { value: "three", label: "Three" },
        { value: "four", label: "Four" },
      ],
      help: "Four across suits cards that carry a title and a link but no description.",
    },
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
      maxLength: 70,
    },
    {
      name: "subheading",
      label: "Line under it",
      kind: "textarea",
      group: "Content",
      maxLength: 140,
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
      help: "Sits on the heading line, at the right-hand end.",
    },
    {
      name: "buttonAction",
      label: "Button action",
      kind: "link",
      group: "Button",
    },
    {
      name: "buttonTone",
      label: "Button colour",
      kind: "select",
      group: "Button",
      display: "segmented",
      options: [
        { value: "outline", label: "Outline" },
        { value: "yellow", label: "Yellow" },
      ],
    },
    {
      name: "cards",
      label: "Cards",
      kind: "repeater",
      group: "Cards",
      maxItems: 8,
      itemNoun: "card",
      itemTitleField: "title",
      itemFields: [
        { name: "image", label: "Photo", kind: "image", group: "Card" },
        {
          name: "title",
          label: "Title",
          kind: "text",
          group: "Card",
          maxLength: 60,
        },
        {
          name: "body",
          label: "Description",
          kind: "textarea",
          group: "Card",
          maxLength: 160,
        },
        {
          name: "linkLabel",
          label: "Link text",
          kind: "text",
          group: "Card",
          maxLength: 24,
          placeholder: "Learn more",
        },
        { name: "action", label: "Links to", kind: "link", group: "Card" },
      ],
    },
  ],
};

const LEGACY_CAROUSEL: SectionDef = {
  type: "legacy_carousel",
  label: "Legacy carousel",
  description:
    "A story in numbered steps on a timeline, with a rail of photographs that moves with it.",
  scope: "template",
  category: "Cards & lists",
  thumb: "timeline",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "FEATURED MOVE",
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 60,
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Content",
      maxLength: 32,
    },
    {
      name: "buttonAction",
      label: "Button action",
      kind: "link",
      group: "Content",
    },
    {
      name: "items",
      label: "Steps",
      kind: "repeater",
      group: "Steps",
      maxItems: 12,
      itemNoun: "step",
      itemTitleField: "title",
      itemFields: [
        {
          name: "image",
          label: "Photo",
          kind: "image",
          group: "Step",
          help: "Shown in the rail below when this step is the one in view.",
        },
        {
          name: "title",
          label: "Title",
          kind: "text",
          group: "Step",
          maxLength: 70,
        },
        {
          name: "body",
          label: "Story",
          kind: "textarea",
          group: "Step",
          maxLength: 200,
        },
        {
          name: "tags",
          label: "Tags",
          kind: "repeater",
          group: "Step",
          maxItems: 4,
          itemNoun: "tag",
          itemTitleField: "label",
          expand: "inline",
          itemFields: [
            { name: "label", label: "Tag", kind: "text", maxLength: 32 },
          ],
        },
      ],
    },
  ],
};

const SECTION_HEADING: SectionDef = {
  type: "section_heading",
  label: "Section heading",
  description: "An eyebrow, a big heading and a line under it, on a plain band.",
  scope: "template",
  category: "Text & image",
  thumb: "richtext",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      maxLength: 40,
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 90,
      help: "A new line in the box is a new line on the page.",
    },
    {
      name: "subheading",
      label: "Line under it",
      kind: "textarea",
      group: "Content",
      maxLength: 320,
    },
    {
      name: "tags",
      label: "Categories",
      kind: "repeater",
      group: "Categories",
      maxItems: 8,
      itemNoun: "category",
      itemTitleField: "label",
      help: "A row of pills under the heading. Leave it empty and nothing is drawn.",
      itemFields: [
        { name: "label", label: "Label", kind: "text", maxLength: 32 },
        { name: "href", label: "Goes to", kind: "page" },
      ],
    },
    {
      name: "background",
      label: "Background",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "bone", label: "Cream", swatch: "#f4f1e9" },
        { value: "white", label: "White", swatch: "#ffffff" },
        { value: "ink", label: "Dark", swatch: "#1c1e1a" },
        { value: "charcoal", label: "Charcoal", swatch: "#171813" },
      ],
    },
    {
      name: "variant",
      label: "Spacing",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "", label: "Standard" },
        { value: "band", label: "Service band" },
      ],
      help: "Service band is the tighter block the Heavy Lift and Installation page uses: fifty above and below, and the line under the heading running the full measure.",
    },
    {
      name: "align",
      label: "Alignment",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "left", label: "Left" },
        { value: "center", label: "Centred, ruled" },
      ],
      help: "Centred, ruled is a page title: centred on white with a line under it, as on Moving Legacies.",
    },
    {
      name: "bottomSpace",
      label: "Space below",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "normal", label: "Normal" },
        { value: "tight", label: "Tight" },
      ],
      help: "Tight is for a heading that leads straight into the section after it.",
    },
  ],
};

const IMPACT_PANEL: SectionDef = {
  type: "impact_panel",
  label: "Impact panel",
  description: "Heading and button over a photo beside three bordered figures.",
  scope: "template",
  category: "Logos & proof",
  thumb: "split",
  fields: [
    { name: "eyebrow", label: "Eyebrow", kind: "text", group: "Content", maxLength: 40 },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 90,
    },
    { name: "body", label: "Body", kind: "textarea", group: "Content", maxLength: 220 },
    { name: "buttonLabel", label: "Button label", kind: "text", group: "Button", maxLength: 24 },
    { name: "buttonAction", label: "Button action", kind: "link", group: "Button" },
    {
      name: "figures",
      label: "Figures",
      kind: "repeater",
      group: "Figures",
      maxItems: 5,
      itemNoun: "figure",
      itemTitleField: "title",
      itemFields: [
        { name: "title", label: "Figure", kind: "text", maxLength: 40, placeholder: "60 trees" },
        { name: "body", label: "What it means", kind: "textarea", maxLength: 160 },
      ],
    },
    { name: "image", label: "Photo", kind: "image", group: "Photo" },
  ],
};

const IMAGE_CARDS: SectionDef = {
  type: "image_cards",
  label: "Image cards",
  description: "Tall photo cards with a title and a line over the foot.",
  scope: "template",
  category: "Cards & lists",
  thumb: "grid",
  fields: [
    { name: "eyebrow", label: "Eyebrow", kind: "text", group: "Content", maxLength: 40 },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 90,
    },
    {
      name: "subheading",
      label: "Line under it",
      kind: "textarea",
      group: "Content",
      maxLength: 200,
    },
    {
      name: "cards",
      label: "Cards",
      kind: "repeater",
      group: "Cards",
      maxItems: 6,
      itemNoun: "card",
      itemTitleField: "title",
      itemFields: [
        { name: "image", label: "Photo", kind: "image", group: "Card" },
        { name: "title", label: "Title", kind: "text", group: "Card", maxLength: 40 },
        { name: "body", label: "Description", kind: "textarea", group: "Card", maxLength: 160 },
      ],
    },
  ],
};

const CREDENTIALS_PANEL: SectionDef = {
  type: "credentials_panel",
  label: "Credentials panel",
  description: "Dark panels of ticked-off commitments beside a photo.",
  scope: "template",
  category: "Logos & proof",
  thumb: "checklist",
  fields: [
    { name: "eyebrow", label: "Eyebrow", kind: "text", group: "Content", maxLength: 40 },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 90,
    },
    {
      name: "panels",
      label: "Panels",
      kind: "repeater",
      group: "Panels",
      maxItems: 4,
      itemNoun: "panel",
      itemTitleField: "title",
      itemFields: [
        { name: "title", label: "Title", kind: "text", group: "Panel", maxLength: 60 },
        {
          name: "points",
          label: "Points",
          kind: "repeater",
          group: "Panel",
          maxItems: 8,
          itemNoun: "point",
          itemTitleField: "text",
          expand: "inline",
          itemFields: [
            { name: "text", label: "Point", kind: "textarea", maxLength: 260 },
          ],
        },
      ],
    },
    { name: "image", label: "Photo", kind: "image", group: "Photo" },
  ],
};

const PROJECT_SPOTLIGHT: SectionDef = {
  type: "project_spotlight",
  label: "Project spotlight",
  description:
    "A heading with a few lines and a button beside it, and a strip of figures under both.",
  scope: "template",
  category: "Logos & proof",
  thumb: "stats",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      maxLength: 40,
    },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 90,
      help: "A new line in the box is a new line on the page.",
    },
    {
      name: "body",
      label: "Body",
      kind: "textarea",
      group: "Content",
      maxLength: 220,
    },
    {
      name: "bodyWidth",
      label: "Text column",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "wide", label: "Wide" },
        { value: "narrow", label: "Narrow" },
      ],
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
      maxLength: 32,
    },
    { name: "buttonAction", label: "Button action", kind: "link", group: "Button" },
    {
      name: "figures",
      label: "Figures",
      kind: "repeater",
      group: "Figures",
      maxItems: 4,
      itemNoun: "figure",
      itemTitleField: "value",
      itemFields: [
        {
          name: "label",
          label: "Label",
          kind: "text",
          maxLength: 40,
          placeholder: "Total weight",
        },
        {
          name: "value",
          label: "Figure",
          kind: "text",
          maxLength: 24,
          placeholder: "500 tons",
        },
      ],
    },
  ],
};

const FEATURED_MOVES: SectionDef = {
  type: "featured_moves",
  label: "Featured moves",
  description:
    "A dark band with a featured story and its photograph; several stories turn into a slider.",
  scope: "template",
  category: "Cards & lists",
  thumb: "split",
  fields: [
    {
      name: "eyebrow",
      label: "Eyebrow",
      kind: "text",
      group: "Content",
      placeholder: "FEATURED MOVE",
    },
    {
      name: "slides",
      label: "Stories",
      kind: "repeater",
      group: "Stories",
      maxItems: 6,
      itemNoun: "story",
      itemTitleField: "heading",
      itemFields: [
        { name: "image", label: "Photo", kind: "image", group: "Story" },
        { name: "heading", label: "Heading", kind: "textarea", group: "Story", maxLength: 80 },
        { name: "body", label: "Line under it", kind: "textarea", group: "Story", maxLength: 200 },
        { name: "buttonLabel", label: "Button label", kind: "text", group: "Story", maxLength: 32 },
        { name: "action", label: "Button action", kind: "link", group: "Story" },
      ],
    },
  ],
};

const LEGACY_GRID: SectionDef = {
  type: "legacy_grid",
  label: "Moves grid",
  description:
    "A heading and photo cards, one for each move, with filters and a Load more button.",
  scope: "template",
  category: "Cards & lists",
  thumb: "grid",
  fields: [
    { name: "eyebrow", label: "Eyebrow", kind: "text", group: "Content", maxLength: 40 },
    { name: "heading", label: "Heading", kind: "textarea", group: "Content", maxLength: 60 },
    { name: "typeLabel", label: "First filter label", kind: "text", group: "Filters", maxLength: 24, help: "The filter over the moves' type. Leave empty to hide it." },
    { name: "locationLabel", label: "Second filter label", kind: "text", group: "Filters", maxLength: 24, help: "The filter over the moves' location. Leave empty to hide it." },
    {
      name: "perPage",
      label: "Moves shown at first",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "3", label: "3" },
        { value: "6", label: "6" },
        { value: "9", label: "9" },
      ],
    },
    { name: "loadMoreLabel", label: "Load more label", kind: "text", group: "Content", maxLength: 24 },
    {
      name: "loadMoreStyle",
      label: "Load more button",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "amber", label: "Yellow" },
        { value: "outline", label: "Outlined" },
      ],
    },
    {
      name: "moves",
      label: "Moves",
      kind: "repeater",
      group: "Moves",
      maxItems: 60,
      itemNoun: "move",
      itemTitleField: "title",
      itemFields: [
        { name: "image", label: "Photo", kind: "image", group: "Move" },
        { name: "title", label: "Title", kind: "text", group: "Move", maxLength: 70 },
        { name: "moveType", label: "Type of move", kind: "text", group: "Move", maxLength: 40, help: "Feeds the first filter, such as Heritage or House." },
        { name: "location", label: "Location", kind: "text", group: "Move", maxLength: 40, help: "Feeds the second filter, such as Sechelt, BC." },
        { name: "spotlight", label: "Show the Spotlight tag", kind: "toggle", group: "Move" },
        { name: "action", label: "Links to", kind: "link", group: "Move" },
      ],
    },
  ],
};

const FILM_STATS: SectionDef = {
  type: "film_stats",
  label: "Film and figures",
  description:
    "A still from a film with a play button, and a row of figures beneath it.",
  scope: "template",
  category: "Text & image",
  thumb: "split",
  fields: [
    { name: "image", label: "Still", kind: "image", group: "Film" },
    { name: "kicker", label: "Small heading", kind: "text", group: "Film", maxLength: 40 },
    { name: "title", label: "Title", kind: "text", group: "Film", maxLength: 80 },
    { name: "durationLabel", label: "Label at the corner", kind: "text", group: "Film", maxLength: 24 },
    { name: "playAction", label: "Play button opens", kind: "link", group: "Film", help: "The film, or the page it lives on." },
    {
      name: "stats",
      label: "Figures",
      kind: "repeater",
      group: "Figures",
      maxItems: 4,
      itemNoun: "figure",
      itemTitleField: "label",
      itemFields: [
        { name: "label", label: "Label", kind: "text", maxLength: 32 },
        { name: "value", label: "Value", kind: "text", maxLength: 32 },
      ],
    },
  ],
};

const STORY_SPLIT: SectionDef = {
  type: "story_split",
  label: "Story panel",
  description:
    "A panel of text beside a photograph: cream with tags, sage with a route, or dark with a before and after.",
  scope: "template",
  category: "Text & image",
  thumb: "split",
  fields: [
    {
      name: "tone",
      label: "Panel colour",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "cream", label: "Cream", swatch: "#f4f1e9" },
        { value: "sage", label: "Sage", swatch: "#d9ddd2" },
        { value: "ink", label: "Dark", swatch: "#1c1e1a" },
      ],
      help: "Cream shows tags, sage shows a route, dark shows a before and after.",
    },
    { name: "heading", label: "Heading", kind: "textarea", group: "Content", maxLength: 60 },
    { name: "body", label: "Paragraph", kind: "textarea", group: "Content" },
    {
      name: "chips",
      label: "Tags",
      kind: "repeater",
      group: "Tags",
      maxItems: 6,
      itemNoun: "tag",
      itemTitleField: "label",
      expand: "inline",
      itemFields: [{ name: "label", label: "Tag", kind: "text", maxLength: 32 }],
      showWhen: { field: "tone", equals: "cream", whenUnset: true },
    },
    {
      name: "route",
      label: "Route stops",
      kind: "repeater",
      group: "Route",
      maxItems: 6,
      itemNoun: "stop",
      itemTitleField: "label",
      expand: "inline",
      itemFields: [{ name: "label", label: "Stop", kind: "text", maxLength: 32 }],
      showWhen: { field: "tone", equals: "sage" },
    },
    { name: "beforeLabel", label: "Before: label", kind: "text", group: "Before and after", maxLength: 32, showWhen: { field: "tone", equals: "ink" } },
    { name: "beforeValue", label: "Before: figure", kind: "text", group: "Before and after", maxLength: 16, showWhen: { field: "tone", equals: "ink" } },
    { name: "afterLabel", label: "After: label", kind: "text", group: "Before and after", maxLength: 32, showWhen: { field: "tone", equals: "ink" } },
    { name: "afterValue", label: "After: figure", kind: "text", group: "Before and after", maxLength: 16, showWhen: { field: "tone", equals: "ink" } },
    { name: "image", label: "Photo", kind: "image", group: "Image" },
    IMAGE_POSITION,
  ],
};

const PHOTO_CTA: SectionDef = {
  type: "photo_cta",
  label: "Photo call to action",
  description: "A full-width photograph under a dark wash, with a centred heading and button.",
  scope: "template",
  category: "Calls to action",
  thumb: "cta",
  fields: [
    { name: "image", label: "Photo", kind: "image", group: "Image" },
    { name: "heading", label: "Heading", kind: "textarea", group: "Content", maxLength: 80 },
    { name: "body", label: "Paragraph", kind: "textarea", group: "Content" },
    { name: "buttonLabel", label: "Button label", kind: "text", group: "Button", maxLength: 32 },
    { name: "buttonAction", label: "Button action", kind: "link", group: "Button" },
  ],
};

const CONTACT_PANEL: SectionDef = {
  type: "contact_panel",
  label: "Phone numbers beside a photo",
  description: "A panel of ways to reach the team, with a photograph beside it.",
  scope: "template",
  category: "Calls to action",
  thumb: "cta",
  fields: [
    {
      name: "tone",
      label: "Panel",
      kind: "select",
      group: "Style",
      display: "segmented",
      options: [
        { value: "", label: "Yellow" },
        { value: "ink", label: "Black" },
      ],
      help: "Black stacks the rows flush, the first on yellow and the last on a wash of it.",
    },
    { name: "heading", label: "Heading", kind: "text", group: "Content", maxLength: 40 },
    {
      name: "lines",
      label: "Ways to reach us",
      kind: "repeater",
      group: "Contact lines",
      maxItems: 8,
      itemNoun: "line",
      itemTitleField: "value",
      expand: "inline",
      addLabel: "Add a line",
      itemFields: [
        { name: "label", label: "Label", kind: "text", group: "Line", maxLength: 40 },
        { name: "value", label: "Number or address", kind: "text", group: "Line", maxLength: 60 },
        {
          name: "kind",
          label: "Opens as",
          kind: "select",
          group: "Line",
          display: "segmented",
          options: [
            { value: "phone", label: "A call" },
            { value: "email", label: "An email" },
          ],
        },
        {
          name: "featured",
          label: "Set large",
          kind: "toggle",
          group: "Line",
          help: "The main number, drawn bigger than the rest.",
        },
        { name: "icon", label: "Icon", kind: "image", group: "Line" },
      ],
    },
    { name: "image", label: "Photo", kind: "image", group: "Image" },
    IMAGE_POSITION,
  ],
};

const SPOTLIGHT_CARDS: SectionDef = {
  type: "spotlight_cards",
  label: "Spotlight cards",
  description: "A centred heading over cards of a photo, a name and a few facts each.",
  scope: "template",
  category: "Text & image",
  thumb: "cards",
  fields: [
    { name: "heading", label: "Heading", kind: "text", group: "Content", maxLength: 60 },
    {
      name: "cards",
      label: "Cards",
      kind: "repeater",
      group: "Cards",
      maxItems: 12,
      itemNoun: "card",
      itemTitleField: "title",
      expand: "inline",
      addLabel: "Add a card",
      itemFields: [
        { name: "image", label: "Photo", kind: "image", group: "Card" },
        { name: "eyebrow", label: "Small line above", kind: "text", group: "Card", maxLength: 40 },
        { name: "title", label: "Title", kind: "text", group: "Card", maxLength: 40 },
        {
          name: "facts",
          label: "Facts",
          kind: "repeater",
          group: "Card",
          maxItems: 5,
          itemNoun: "fact",
          itemTitleField: "label",
          expand: "inline",
          addLabel: "Add a fact",
          itemFields: [
            { name: "label", label: "Label", kind: "text", group: "Fact", maxLength: 40 },
            { name: "value", label: "Value", kind: "text", group: "Fact", maxLength: 60 },
          ],
        },
      ],
    },
  ],
};

const INTRO_CARDS: SectionDef = {
  type: "intro_cards",
  label: "Intro and photo cards",
  description:
    "A heading and a paragraph beside two photo cards, each with a title and a line.",
  scope: "template",
  category: "Cards & lists",
  thumb: "grid",
  fields: [
    { name: "eyebrow", label: "Eyebrow", kind: "text", group: "Content", maxLength: 40 },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 90,
    },
    { name: "body", label: "Paragraph", kind: "textarea", group: "Content" },
    {
      name: "cards",
      label: "Cards",
      kind: "repeater",
      group: "Cards",
      maxItems: 4,
      itemNoun: "card",
      itemTitleField: "title",
      itemFields: [
        { name: "image", label: "Photo", kind: "image", group: "Card" },
        { name: "title", label: "Title", kind: "text", group: "Card", maxLength: 40 },
        { name: "body", label: "Description", kind: "textarea", group: "Card", maxLength: 200 },
      ],
    },
  ],
};

const OFFER_FORM: SectionDef = {
  type: "offer_form",
  label: "Offer form",
  description:
    "A breadcrumb and heading over a white form card: ruled blocks of fields, a notice and a signature row, with a Print button and a submit button.",
  scope: "template",
  category: "Calls to action",
  thumb: "form",
  tabs: [
    { id: "page", label: "Page" },
    { id: "form", label: "Form" },
    { id: "submissions", label: "Submissions" },
  ],
  fields: [
    {
      name: "crumbs",
      label: "Breadcrumb",
      kind: "repeater",
      group: "Breadcrumb",
      tab: "page",
      maxItems: 6,
      itemNoun: "step",
      itemTitleField: "label",
      expand: "inline",
      addLabel: "Add a step",
      itemFields: [
        { name: "label", label: "Label", kind: "text", group: "Step", maxLength: 40 },
        {
          name: "action",
          label: "Links to",
          kind: "link",
          group: "Step",
          help: "Leave unset for a step that is not a link. The last step is the page you are on, set in amber.",
        },
      ],
    },
    {
      name: "heading",
      label: "Heading",
      kind: "text",
      group: "Content",
      tab: "page",
      maxLength: 60,
    },
    { name: "logo", label: "Logo on the form", kind: "image", group: "Card", tab: "page" },
    {
      name: "printLabel",
      label: "Print button",
      kind: "text",
      group: "Card",
      tab: "page",
      maxLength: 20,
      help: "Opens the browser's print dialog. Leave empty for no button.",
    },
    {
      name: "title",
      label: "Form title",
      kind: "text",
      group: "Card",
      tab: "page",
      maxLength: 60,
    },
    {
      name: "blocks",
      label: "Blocks",
      kind: "repeater",
      group: "Blocks",
      tab: "form",
      maxItems: 12,
      itemNoun: "block",
      itemTitleField: "heading",
      expand: "inline",
      addLabel: "Add a block",
      itemFields: [
        {
          name: "kind",
          label: "Block",
          kind: "select",
          group: "Block",
          display: "segmented",
          options: [
            { value: "fields", label: "Fields" },
            { value: "notice", label: "Grey notice" },
          ],
        },
        { name: "heading", label: "Heading", kind: "text", group: "Block", maxLength: 120, showWhen: { field: "kind", equals: "fields", whenUnset: true } },
        { name: "subheading", label: "Small line under it", kind: "text", group: "Block", maxLength: 80, showWhen: { field: "kind", equals: "fields", whenUnset: true } },
        {
          name: "rules",
          label: "Rules",
          kind: "select",
          group: "Block",
          display: "segmented",
          options: [
            { value: "none", label: "None" },
            { value: "bottom", label: "Below" },
            { value: "both", label: "Above and below" },
          ],
          showWhen: { field: "kind", equals: "fields", whenUnset: true },
        },
        { name: "numbered", label: "Number the fields", kind: "toggle", group: "Block", showWhen: { field: "kind", equals: "fields", whenUnset: true } },
        {
          name: "divided",
          label: "Rule between two columns",
          kind: "toggle",
          group: "Block",
          help: "Half-width fields set in two columns, with a vertical rule down the middle. The signature row.",
          showWhen: { field: "kind", equals: "fields", whenUnset: true },
        },
        {
          name: "fields",
          label: "Fields",
          kind: "repeater",
          group: "Fields",
          maxItems: 20,
          itemNoun: "field",
          itemTitleField: "label",
          expand: "inline",
          addLabel: "Add a field",
          showWhen: { field: "kind", equals: "fields", whenUnset: true },
          itemFields: [
            { name: "label", label: "Label", kind: "text", group: "Field", maxLength: 120 },
            { name: "note", label: "Small print beside the label", kind: "text", group: "Field", maxLength: 60 },
            {
              name: "type",
              label: "Type",
              kind: "select",
              group: "Field",
              options: [
                { value: "text", label: "Short text" },
                { value: "email", label: "Email" },
                { value: "phone", label: "Phone" },
                { value: "date", label: "Date" },
                { value: "checkbox", label: "Tick box" },
              ],
            },
            {
              name: "width",
              label: "Width",
              kind: "select",
              group: "Field",
              options: [
                { value: "half", label: "Half" },
                { value: "third", label: "A third" },
                { value: "full", label: "Full" },
                { value: "wide", label: "Fills the row" },
                { value: "narrow", label: "Narrow (170px)" },
              ],
              help: "Fields share a row until it is full. Fills the row next to Narrow makes the Subject and Removed pairs.",
            },
            { name: "placeholder", label: "Grey text in the field", kind: "text", group: "Field", maxLength: 40 },
            { name: "boxed", label: "Boxed, not a line", kind: "toggle", group: "Field" },
            {
              name: "sends",
              label: "Saved to the lead as",
              kind: "select",
              group: "Field",
              options: [
                { value: "message", label: "Written in the message" },
                { value: "name", label: "Name" },
                { value: "email", label: "Email" },
                { value: "phone", label: "Phone" },
              ],
              help: "A lead needs a name and an email. Everything else goes in the message under its label.",
            },
            { name: "required", label: "Required", kind: "toggle", group: "Field" },
            {
              name: "officeUse",
              label: "For Nickel Bros only",
              kind: "toggle",
              group: "Field",
              help: "Greyed out for the visitor, and not sent.",
            },
          ],
        },
        {
          name: "footnote",
          label: "Line under the fields",
          kind: "textarea",
          group: "Block",
          maxLength: 240,
          showWhen: { field: "kind", equals: "fields", whenUnset: true },
        },
        {
          name: "notice",
          label: "Notice",
          kind: "richtext",
          group: "Notice",
          showWhen: { field: "kind", equals: "notice" },
        },
      ],
    },
    {
      name: "submitLabel",
      label: "Button label",
      kind: "text",
      group: "Submit button",
      tab: "form",
      placeholder: "Submit Offer",
      maxLength: 24,
    },
    {
      name: "inbox",
      label: "Inbox",
      kind: "email",
      group: "Send submissions to",
      tab: "submissions",
      placeholder: "enquiries@nickelbros.com",
    },
    {
      name: "successMessage",
      label: "Success message",
      kind: "textarea",
      group: "After someone submits",
      tab: "submissions",
      maxLength: 240,
    },
  ],
};

const CHECKLIST_PANEL: SectionDef = {
  type: "checklist_panel",
  label: "Photo and checklist",
  description:
    "A photograph beside a yellow panel with a heading, a line, a checklist and a button.",
  scope: "template",
  category: "Text & image",
  thumb: "split",
  fields: [
    { name: "image", label: "Photo", kind: "image", group: "Photo" },
    {
      name: "heading",
      label: "Heading",
      kind: "textarea",
      group: "Content",
      maxLength: 90,
    },
    {
      name: "body",
      label: "Body",
      kind: "textarea",
      group: "Content",
      maxLength: 220,
    },
    {
      name: "items",
      label: "Checklist",
      kind: "repeater",
      group: "Checklist",
      maxItems: 8,
      itemNoun: "item",
      itemTitleField: "text",
      itemFields: [
        { name: "text", label: "Item", kind: "textarea", maxLength: 140 },
      ],
    },
    {
      name: "buttonLabel",
      label: "Button label",
      kind: "text",
      group: "Button",
      maxLength: 32,
    },
    { name: "buttonAction", label: "Button action", kind: "link", group: "Button" },
  ],
};

export const SECTION_LIBRARY: SectionDef[] = [
  HERO,
  HERO_GATEWAY,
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
  CONTACT_FORM,
  STORY_TIMELINE,
  DUO_PANELS,
  TESTIMONIALS,
  PHOTO_ROW,
  FAQ_ACCORDION,
  NEWSLETTER,
  NEWS_RAIL,
  HOMES_FINDER,
  SERVICE_CARDS,
  LEGACY_CAROUSEL,
  SECTION_HEADING,
  IMPACT_PANEL,
  IMAGE_CARDS,
  CREDENTIALS_PANEL,
  PROJECT_SPOTLIGHT,
  CHECKLIST_PANEL,
  INTRO_CARDS,
  FILM_STATS,
  STORY_SPLIT,
  PHOTO_CTA,
  CONTACT_PANEL,
  OFFER_FORM,
  SPOTLIGHT_CARDS,
  FEATURED_MOVES,
  LEGACY_GRID,

  /* Placed by the kind of page, not offered in the Add section library. */
  LISTINGS_SEARCH,
  FEATURED_HOMES,
  PROJECT_GRID,
  PROJECT_HERO,
  PROJECT_OVERVIEW,
  PROJECT_CHALLENGE,
  PROJECT_STATS,
  PROJECT_GALLERY,
  HOME_SUMMARY,
  HOME_VIDEO,
  HOME_ABOUT,
  HOME_LOCATION,
  HOME_CTA,
  ITEM_CTA,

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
    if (
      field.kind === "repeater" ||
      field.kind === "portfolio" ||
      field.kind === "chips"
    )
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
    if (
      field.kind === "repeater" ||
      field.kind === "portfolio" ||
      field.kind === "chips"
    )
      data[field.name] = [];
    // A linked field holds nothing: its value is the record's, read at
    // render time, and a copy here would be a copy that goes stale.
    else if (field.kind === "linked") data[field.name] = null;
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
  hero_gateway: {
    heading: "Replace this with the headline for this page",
    overlay: 45,
    links: [
      { label: "First choice", tone: "amber", action: { mode: "page" } },
      { label: "Second choice", tone: "outline", action: { mode: "page" } },
    ],
    noteHighlight: "A short promise",
    noteTail: "and the line after it",
  },
  story_timeline: {
    heading: "Replace this with the heading for this list",
    buttonLabel: "Read more",
    background: "ink",
    milestones: [
      { year: "Year", title: "What happened", body: "" },
      { year: "Year", title: "What happened next", body: "" },
      { year: "Year", title: "And after that", body: "" },
    ],
  },
  duo_panels: {
    height: "tall",
    panels: [
      { title: "First panel", body: "One line on where this one goes." },
      { title: "Second panel", body: "One line on where this one goes." },
    ],
  },
  testimonials: {
    eyebrow: "TESTIMONIALS",
    heading: "Replace this with the heading for this section",
    showSides: false,
    background: "bone",
    quotes: [{ quote: "", attribution: "", side: "industrial" }],
  },
  photo_row: {
    showArrows: true,
    background: "bone",
    photos: [{ caption: "" }, { caption: "" }],
  },
  faq_accordion: {
    eyebrow: "GOOD TO KNOW",
    heading: "Frequently Asked Questions",
    showSides: false,
    background: "bone",
    buttonLabel: "See all questions",
    questions: [
      { question: "A question people ask", answer: "", side: "industrial" },
      { question: "Another one", answer: "", side: "industrial" },
    ],
  },
  newsletter: {
    eyebrow: "NEWSLETTER",
    heading: "Replace this with the heading for this band",
    body: "A sentence or two on what people get for signing up.",
    placeholder: "Email address",
    buttonLabel: "Subscribe",
    background: "amber",
  },
  news_rail: {
    eyebrow: "IN THE NEWS",
    heading: "Replace this with the heading for this section",
    items: [
      { title: "A headline for the story", linkLabel: "Read More", action: { mode: "page" } },
      { title: "Another story worth reading", linkLabel: "Read More", action: { mode: "page" } },
    ],
  },
  homes_finder: {
    eyebrow: "AVAILABLE HOMES",
    heading: "Replace this with the heading for this section",
    subheading: "One line on what a visitor can do here.",
    keywordLabel: "Type keyword",
    filters: ["region", "price", "bedrooms", "advanced"],
    searchLabel: "Search",
    searchAction: { mode: "page" },
    mapCaption: "Where the homes are",
    clusters: [
      { count: "12", x: 22, y: 42 },
      { count: "7", x: 60, y: 60 },
    ],
    featuredLabel: "FEATURED MOVES",
    featured: [
      { title: "A move worth showing", linkLabel: "Learn more", action: { mode: "page" } },
      { title: "Another move", linkLabel: "Learn more", action: { mode: "page" } },
      { title: "And one more", linkLabel: "Learn more", action: { mode: "page" } },
    ],
  },
  service_cards: {
    eyebrow: "WHAT WE DO",
    heading: "Replace this with the heading for this section",
    subheading: "One line on what the cards below are.",
    cards: [
      { title: "First service", body: "A sentence on what this one is.", linkLabel: "Learn more", action: { mode: "page" } },
      { title: "Second service", body: "A sentence on what this one is.", linkLabel: "Learn more", action: { mode: "page" } },
      { title: "Third service", body: "A sentence on what this one is.", linkLabel: "Learn more", action: { mode: "page" } },
      { title: "Fourth service", body: "A sentence on what this one is.", linkLabel: "Learn more", action: { mode: "page" } },
    ],
  },
  section_heading: {
    eyebrow: "EYEBROW",
    heading: "Replace this with the heading",
    subheading: "One line on what follows.",
    background: "bone",
  },
  project_spotlight: {
    heading: "Replace this with the project's name",
    body: "Two sentences on what was moved and how far.",
    buttonLabel: "See Our Moving Legacies",
    figures: [
      { label: "Total weight", value: "500 tons" },
      { label: "Of living space", value: "6,200 sq ft" },
      { label: "Year built", value: "1923" },
      { label: "How it travelled", value: "By barge" },
    ],
  },
  film_stats: {
    kicker: "Watch the Move",
    title: "Replace this with the film's title",
    durationLabel: "Video",
    stats: [
      { label: "Built", value: "1923" },
      { label: "Square feet", value: "6,200" },
    ],
  },
  story_split: {
    tone: "cream",
    heading: "Replace this with the heading",
    body: "A short paragraph of the story.",
    chips: [{ label: "A tag" }],
  },
  offer_form: {
    heading: "Purchase offer form",
    title: "OFFER TO PURCHASE",
    crumbs: [{ label: "Home" }, { label: "Purchase offer form" }],
    blocks: [
      {
        kind: "fields",
        heading: "",
        rules: "none",
        fields: [{ label: "Name", type: "text", width: "half", sends: "name", required: true }],
      },
    ],
    submitLabel: "Submit Offer",
  },
  spotlight_cards: {
    heading: "Replace this with the heading",
    cards: [
      {
        eyebrow: "Name",
        title: "Project name",
        facts: [{ label: "A label", value: "What it says" }],
      },
    ],
  },
  contact_panel: {
    heading: "Prefer to Call?",
    lines: [
      { label: "Main line", value: "1-866-000-0000", kind: "phone", featured: true },
      { label: "Email Us", value: "name@example.com", kind: "email" },
    ],
  },
  photo_cta: {
    heading: "Replace this with the heading",
    body: "A line before the button.",
    buttonLabel: "See Our Moving Legacies",
  },
  featured_moves: {
    eyebrow: "FEATURED MOVE",
    slides: [
      {
        heading: "Replace this with the story's heading",
        body: "A line on what happened.",
        buttonLabel: "Read The Full Story",
      },
    ],
  },
  legacy_grid: {
    heading: "More Moving Legacies",
    typeLabel: "Type of move",
    locationLabel: "Location",
    perPage: "3",
    loadMoreLabel: "Load More Moves",
    moves: [
      { title: "A move", moveType: "House", location: "Vancouver, BC" },
      { title: "Another move", moveType: "Heritage", location: "Seattle, WA" },
    ],
  },
  intro_cards: {
    eyebrow: "WHY AN UPCYCLED HOME",
    heading: "Replace this with the heading for this section",
    body: "A sentence on what the cards show.",
    cards: [
      { title: "First card", body: "What the first card is about." },
      { title: "Second card", body: "What the second card is about." },
    ],
  },
  checklist_panel: {
    heading: "Replace this with the heading for this panel",
    body: "A sentence on what to send us.",
    buttonLabel: "Get Expert Advice",
    items: [{ text: "First thing to send" }, { text: "Second thing to send" }],
  },
  impact_panel: {
    eyebrow: "Our Impact",
    heading: "Replace this with the heading for this section",
    body: "A sentence on why it matters.",
    buttonLabel: "See Our Impact",
    buttonAction: { mode: "page" },
    figures: [
      { title: "A figure", body: "What the figure means." },
      { title: "Another figure", body: "What the figure means." },
      { title: "A third figure", body: "What the figure means." },
    ],
  },
  image_cards: {
    eyebrow: "OUR VALUES",
    heading: "Replace this with the heading",
    subheading: "One line on what the cards are.",
    cards: [
      { title: "First", body: "A sentence on this one." },
      { title: "Second", body: "A sentence on this one." },
      { title: "Third", body: "A sentence on this one." },
    ],
  },
  credentials_panel: {
    eyebrow: "Backed By",
    heading: "Replace this with the heading",
    panels: [
      { title: "First panel", points: [{ text: "A point." }, { text: "Another point." }] },
      { title: "Second panel", points: [{ text: "A point." }] },
    ],
  },
  legacy_carousel: {
    eyebrow: "FEATURED MOVE",
    heading: "Replace this with the heading for this story",
    buttonLabel: "See the stories",
    buttonAction: { mode: "page" },
    items: [
      {
        title: "What happened first",
        body: "A sentence or two on this step.",
        tags: [{ label: "A tag" }, { label: "Another" }],
      },
      { title: "What happened next", body: "A sentence or two on this step.", tags: [] },
      { title: "And after that", body: "A sentence or two on this step.", tags: [] },
    ],
  },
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
  listings_search: {
    source: "residential_listing",
    which: "all",
    sort: "newest",
    filters: ["keyword", "region", "price", "bedrooms", "advanced"],
    bands: [
      { label: "Affordable", colour: "light", range: "Under $100k" },
      { label: "Moderate", colour: "amber", range: "$100k – $250k" },
      { label: "Highest", colour: "ink", range: "Over $250k" },
    ],
    viewLabel: "View",
  },
  project_grid: {
    source: "industrial_portfolio",
    which: "all",
    sort: "newest",
    filterLabel: "FILTER BY",
    layout: "two",
    perPage: "6",
    linkText: "READ MORE",
    emptyMessage: "No projects in this industry yet.",
  },
  contact_form: {
    eyebrow: "GOT ANY QUESTIONS?",
    heading: "Contact Us",
    intro:
      "Have a structure that needs moving, a home you're interested in, or a general question? Here's how to reach the right team.",
    formFields: [
      { type: "short", label: "Name", width: "half", required: true },
      { type: "email", label: "Email", width: "half", required: true },
      { type: "phone", label: "Phone", width: "half", required: false },
      {
        type: "dropdown",
        label: "Region",
        width: "half",
        required: true,
        options: [
          { label: "Greater Vancouver" },
          { label: "Vancouver Island" },
          { label: "Washington" },
        ],
      },
      { type: "long", label: "Message", width: "full", required: true },
    ],
    submitLabel: "Send Message",
    delivery: "one",
    then: "message",
    successMessage:
      "Thanks! Your message is on its way to the right team. We'll be in touch within one business day.",
    background: "light",
    columns: "split",
  },
  project_hero: { overlay: 45 },
  project_overview: { eyebrow: "Project Overview" },
  project_challenge: {
    challengeLabel: "The Challenge",
    solutionLabel: "The Solution",
  },
  project_stats: { background: "ink" },
  project_gallery: { columns: "two" },
  home_summary: {
    priceNote:
      "The house, local delivery, and lowering onto the foundation. Price may vary based on final location, site accessibility, utility line work, or barging requirements.",
    mainButton: {
      label: "Download Purchase Offer Form",
      mode: "page",
      href: "/residential/purchase-offer",
    },
    contact: {
      label: "Contact Us",
      mode: "page",
      href: "/residential/get-expert-advice",
    },
  },
  home_video: { heading: "House Video" },
  home_about: {
    eyebrow: "The Home",
    heading: "About the Home",
    floorNote:
      "Floor plans are drawn to give a sense of layout and are not to scale. Ask us for the full plan set.",
  },
  home_location: {
    eyebrow: "Where it stands",
    heading: "Home Location",
    directionsLabel: "Get Directions",
  },
  home_cta: {
    eyebrow: "Buying this home",
    heading: "We Move It.\nYou Own It.",
    body: "We handle the move, the delivery and the lowering onto your foundation. Talk to us about what it takes to bring this house to your land.",
    image: { url: "/seed/residential/home-details/cta.png", alt: "A house being moved on a trailer" },
    primary: { label: "Get Expert Advice", mode: "page", href: "/residential/get-expert-advice" },
    secondary: { label: "Why Upcycled Homes", mode: "page", href: "/residential/why-upcycled-homes" },
  },
  item_cta: {
    eyebrow: "GET STARTED",
    heading: "Have A Similar Project?",
    buttonLabel: "Talk To Our Engineers",
    background: "amber",
  },
};

/** A new section pre-filled with sample content for the admin to replace. */
/**
 * Whether a header's data is the Residential header. It is the only header
 * with a button, and the only one whose switch points at a Residential page,
 * so the data says which it is without a flag of its own to keep in step.
 */
export const isResidentialHeader = (data: Record<string, unknown>): boolean =>
  data.side === "residential" &&
  typeof data.ctaLabel === "string" &&
  data.ctaLabel.length > 0;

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
/**
 * Fields a change implies, merged in alongside it.
 *
 * Routing a form by answer means one inbox per answer, and the answers are
 * already written down in the dropdown. Asking the admin to retype them is
 * asking for a typo that silently sends nobody the enquiry, so the rows
 * arrive filled in and they only fill in the addresses.
 */
export function derivedData(
  type: string,
  data: Record<string, unknown>,
  field: string,
  value: unknown
): Record<string, unknown> | null {
  if (type !== "contact_form" || field !== "delivery" || value !== "route") {
    return null;
  }
  if (Array.isArray(data.routes) && data.routes.length > 0) return null;

  const formFields = Array.isArray(data.formFields)
    ? (data.formFields as Record<string, unknown>[])
    : [];
  const dropdown = formFields.find((f) => f.type === "dropdown");
  if (!dropdown) return null;

  const options = Array.isArray(dropdown.options)
    ? (dropdown.options as Record<string, unknown>[])
    : [];
  const routes = options
    .map((o) => String(o.label ?? "").trim())
    .filter(Boolean)
    .map((answer) => ({ answer, email: "" }));
  if (!routes.length) return null;

  return { routeField: String(dropdown.label ?? "").trim(), routes };
}

export function visible(field: FieldDef, data?: Record<string, unknown>): boolean {
  if (!field.showWhen) return true;
  const current = data?.[field.showWhen.field];
  // Never written means the controlling field is still on its default, and
  // each condition states what that is rather than this guessing at it.
  if (current === undefined || current === "")
    return field.showWhen.whenUnset ?? false;
  const { equals } = field.showWhen;
  return Array.isArray(equals)
    ? equals.includes(current as string)
    : current === equals;
}
