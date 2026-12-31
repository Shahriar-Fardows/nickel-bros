import type { TemplateSlot } from "../pageTemplates";
import { page, seedIcon, seedPhoto } from "./shared";

/**
 * The Heritage Building Relocation page, as the drawing has it. Every value
 * is an ordinary field of an ordinary library section, so each one stays
 * editable from the page editor once the page exists.
 */

const photo = seedPhoto("heritage");
const icon = seedIcon("heritage");

export const HERITAGE_BUILDING_SLOTS: TemplateSlot[] = [
  {
    type: "hero_gateway",
    name: "Hero",
    data: {
      size: "service",
      backgroundImage: photo("hero", "A heritage building being moved by barge"),
      heading: "Moving Heritage. Preserving History",
      body: "We relocate heritage buildings with care, preserving their character, craftsmanship and the stories they carry for generations to come.",
      links: [],
      noteHighlight: "",
      noteTail: "",
    },
  },
  {
    type: "feature_grid",
    name: "Historic Buildings We Relocate",
    data: {
      tone: "light",
      headingGap: "tight",
      eyebrow: "",
      heading: "Historic Buildings We Relocate",
      items: [
        {
          icon: icon("icon-homes"),
          title: "Heritage Homes",
          body: "Homes with distinctive architecture, craftsmanship and stories worth preserving.",
        },
        {
          icon: icon("icon-landmarks"),
          title: "Community Landmarks",
          body: "Churches, halls and other buildings that hold a special place in their communities.",
        },
        {
          icon: icon("icon-commercial"),
          title: "Commercial Buildings",
          body: "Historic shops, offices and warehouses with potential for continued use.",
        },
        {
          icon: icon("icon-institutional"),
          title: "Institutional Buildings",
          body: "Schools, fire halls and public buildings that connect communities to their past.",
        },
      ],
      note: "Beyond the move, we consult on engineering and logistics, including feasibility, structural documentation, and route planning. Site visits and estimates are always free.",
    },
  },
  {
    type: "text_image",
    name: "Working Together To Preserve Heritage",
    data: {
      tone: "yellow",
      bodyStyle: "full",
      imagePosition: "left",
      eyebrow: "",
      heading: "Working Together To Preserve Heritage",
      body: "<p>We work with governments, universities, parks agencies, architects and engineers to lift and relocate historic buildings. Alongside structural moving, we offer engineering and logistics consulting, including feasibility assessments, structural documentation and route planning. No structure is too large, too old or too valuable for us to help explore its next chapter.</p>",
      buttonLabel: "",
      image: photo("working-together", "Our crew with a heritage building"),
    },
  },
  {
    type: "project_spotlight",
    name: "A Recent Relocation",
    data: {
      eyebrow: "A RECENT RELOCATION",
      heading: "UBC's Historic \nOld Fire Hall",
      body: "In 2024, we relocated UBC's Old Fire Hall, a landmark built in 1926, one of the first structures on the Point Grey campus, and a fire station until 1982.",
      bodyWidth: "narrow",
      buttonLabel: "See Our Moving Legacies",
      buttonAction: page("/residential/moving-legacies"),
      figures: [],
    },
  },
  {
    type: "photo_row",
    name: "Photographs",
    data: {
      layout: "pair",
      background: "bone",
      showArrows: true,
      photos: [
        {
          image: photo("fire-hall-1", "The Old Fire Hall on a trailer"),
          caption: "The Old Fire Hall on a trailer",
        },
        {
          image: photo("fire-hall-2", "The Old Fire Hall on its way"),
          caption: "The Old Fire Hall on its way",
        },
      ],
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
        "Have a heritage structure that needs a plan, or a feasibility question before you go any further? Reach out, there's no cost to find out what's possible.",
      buttonLabel: "Get Expert Advice",
      buttonLink: "/residential/get-expert-advice",
      secondButtonLabel: "",
      secondButtonLink: "",
    },
  },
];
