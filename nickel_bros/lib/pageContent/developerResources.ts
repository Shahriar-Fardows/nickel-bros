import type { TemplateSlot } from "../pageTemplates";
import { seedPhoto } from "./shared";

/**
 * The Residential Developer Resources page: why a developer would consider
 * relocation, what it costs to compare, whether a building can move, how
 * Nickel Bros helps and what to send first. Every value is a field of a
 * library section, so each stays editable from the page editor.
 */

const photo = seedPhoto("developer-resources");
const icon = (file: string) => ({
  url: `/seed/residential/developer-resources/${file}.png`,
  alt: "",
});

export const DEVELOPER_RESOURCES_SLOTS: TemplateSlot[] = [
  {
    type: "hero_gateway",
    name: "Hero",
    data: {
      size: "resource",
      backgroundImage: photo("hero", "A house on a barge beside a crane"),
      heading: "Before Demolition.\nExplore Relocation",
      body: "An existing building may still have a future beyond your development site. Understanding the options early can help you assess whether relocation makes sense for your property, budget, and schedule.",
      links: [],
      noteHighlight: "",
      noteTail: "",
    },
  },
  {
    type: "feature_grid",
    name: "Why Consider Relocation",
    data: {
      tone: "light",
      columns: "three",
      tileSize: "large",
      headingGap: "tight",
      eyebrow: "",
      heading: "Why Consider Relocation?",
      subheading: "",
      items: [
        {
          icon: icon("icon-environment"),
          title: "Environmental & Community Value",
          body: "Keeping a building in use preserves usable materials, reduces demolition waste, and creates opportunities for another home or community use.",
        },
        {
          icon: icon("icon-cost"),
          title: "Potential Cost Advantages",
          body: "Relocation may offer financial advantages compared with demolition and disposal. The outcome depends on the building’s suitability, marketability, and the work required.",
        },
        {
          icon: icon("icon-practical"),
          title: "A Practical Development Option",
          body: "Early assessment helps establish whether a building can be removed within your project’s access, approval, and scheduling requirements.",
        },
      ],
      note: "",
    },
  },
  {
    type: "text_image",
    name: "Understanding The Costs",
    data: {
      tone: "cream",
      variant: "resource",
      imagePosition: "right",
      eyebrow: "",
      heading: "Understanding\nThe Costs",
      body: "<p>A meaningful comparison considers the work and responsibilities involved in each option. Building condition, hazardous materials, site preparation, transport requirements, and timing can all affect the financial picture.</p>",
      emphasis:
        "Nickel Bros can review the relocation opportunity and clarify the proposed scope, estimated costs, and responsibilities so you have a clearer basis for your decision.",
      buttonLabel: "",
      image: photo("costs", "Two heritage houses on a heavy transport trailer"),
    },
  },
  {
    type: "text_image",
    name: "Can Your Building Be Relocated",
    data: {
      tone: "charcoal",
      variant: "resource",
      imagePosition: "left",
      eyebrow: "",
      heading: "Can Your\nBuilding Be\nRelocated?",
      body: "<p>Suitability involves more than whether a building can physically move. Its condition, dimensions, potential for reuse or resale, site access, and available transport routes all matter.</p><p>Your development schedule is also part of the assessment. Starting early leaves more time to explore options and coordinate listing, approvals, and removal.</p>",
      emphasis: "",
      buttonLabel: "",
      image: photo("relocated", "A house being moved on a trailer"),
    },
  },
  {
    type: "feature_grid",
    name: "How We Help",
    data: {
      tone: "light",
      columns: "three",
      tileSize: "large",
      headingGap: "roomy",
      eyebrow: "",
      heading: "How We Help",
      subheading: "",
      items: [
        {
          icon: icon("icon-assess"),
          title: "Assess the Opportunity",
          body: "Review the building, property information, and development plans.",
        },
        {
          icon: icon("icon-options"),
          title: "Explore the Options",
          body: "Assess relocation and resale potential, access requirements, and estimated costs.",
        },
        {
          icon: icon("icon-coordinate"),
          title: "Coordinate the Next Steps",
          body: "Discuss listing and removal arrangements, responsibilities, and timing around your project.",
        },
      ],
      note: "",
    },
  },
  {
    type: "text_image",
    name: "Start With What You Have",
    data: {
      tone: "cream",
      variant: "resource",
      imagePosition: "right",
      eyebrow: "",
      heading: "Start With What\nYou Have",
      body: "<p>Share the property address, photographs, and your anticipated redevelopment timeline. Building dimensions, drawings, and any available hazardous materials reports can help inform the review.</p>",
      emphasis: "",
      buttonLabel: "",
      image: photo("start", "A house lifted on cribbing beside tall trees"),
    },
  },
  {
    type: "cta_banner",
    name: "Discuss Your Property",
    data: {
      background: "amber_large",
      eyebrow: "",
      heading: "Discuss Your Property",
      subtext: "Want to see how relocation has worked for other developers?",
      buttonLabel: "Get Expert Advice",
      buttonLink: "/residential/get-expert-advice",
      secondButtonLabel: "",
      secondButtonLink: "",
    },
  },
];
