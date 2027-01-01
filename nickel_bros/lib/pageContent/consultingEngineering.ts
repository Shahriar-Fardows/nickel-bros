import type { TemplateSlot } from "../pageTemplates";
import { page, seedPhoto } from "./shared";

/**
 * The Consulting & Engineering page, as the drawing has it. Every value is a
 * field of a library section, so each stays editable from the page editor.
 */

const photo = seedPhoto("consulting");
const icon = (file: string) => ({
  url: `/seed/residential/consulting/${file}.png`,
  alt: "",
});

export const CONSULTING_ENGINEERING_SLOTS: TemplateSlot[] = [
  {
    type: "hero_gateway",
    name: "Hero",
    data: {
      size: "service",
      backgroundImage: photo("hero", "Engineers beside a heavy load"),
      heading: "The Engineering \nBehind Every Move",
      body: "From assessing feasibility to planning the move, our team brings engineering expertise and field experience to your project’s unique challenges.",
      links: [],
      noteHighlight: "",
      noteTail: "",
    },
  },
  {
    type: "feature_grid",
    name: "What We Offer",
    data: {
      tone: "light",
      headingGap: "tight",
      eyebrow: "",
      heading: "What We Offer",
      subheading:
        "Engineering support at every step, before the first house is lifted or moved.",
      items: [
        {
          icon: icon("icon-plans"),
          title: "Engineering Plans And Technical Documentation",
          body: "Support lifting, relocation, and permit applications.",
        },
        {
          icon: icon("icon-feasibility"),
          title: "Feasibility Assessment",
          body: "Evaluate the building’s condition, site access, and route requirements for a proposed raise or move.",
        },
        {
          icon: icon("icon-planning"),
          title: "Move Planning",
          body: "Coordinate equipment, site logistics, and the sequence of work.",
        },
        {
          icon: icon("icon-consulting"),
          title: "Project Consulting",
          body: "Practical advice for homeowners, developers, and project teams, including heritage relocation.",
        },
      ],
      note: "We also work with developers planning something bigger. Site visits and detailed estimates are always free.",
    },
  },
  {
    type: "text_image",
    name: "Plan Early",
    data: {
      tone: "cream",
      imagePosition: "right",
      eyebrow: "",
      heading:
        "We can help you evaluate and plan your project early to save you money in the end",
      body: "<p>Nickel Bros has decades-long experience working with real-world engineering for structural moving and lifting. <strong>Some of the services we offer include:</strong></p><ul><li>Consulting services with professional engineering staff for official plans and permits</li><li>Structural evaluation of a building for moving or lifting</li><li>Site logistics and planning</li><li>Consult for the moving or lifting of <strong>historic or protected structures</strong></li><li>Large-development job consulting. Want to develop a community of moved houses over time for either a planned community or mixed-income development? We can help.</li></ul>",
      buttonLabel: "",
      image: photo("plan", "A moved house on a city street"),
    },
  },
  {
    type: "text_image",
    name: "Industrial Project",
    data: {
      tone: "charcoal",
      imagePosition: "left",
      eyebrow: "",
      heading: "Working on an Industrial Project Instead?",
      body: "<p>We also consult on large industrial moving jobs. If that's what brought you here, our industrial division can help.</p>",
      buttonLabel: "Visit Our Industrial Division",
      buttonAction: page("/"),
      image: photo("industrial", "A yellow ship loader on a barge"),
    },
  },
  {
    type: "cta_banner",
    name: "Talk To Us",
    data: {
      background: "yellow",
      eyebrow: "",
      heading: "Talk To Us",
      subtext:
        "Have a project that needs engineering input? Let's talk it through.",
      buttonLabel: "Get Expert Advice",
      buttonLink: "/residential/get-expert-advice",
      secondButtonLabel: "",
      secondButtonLink: "",
    },
  },
];
