import type { TemplateSlot } from "../pageTemplates";
import { MADISON_SLOTS, seedIcon, seedPhoto } from "./shared";

/**
 * The House Lifting/Raising page, as the drawing has it. Every value is an
 * ordinary field of an ordinary library section, so each one stays editable
 * from the page editor once the page exists.
 */

const photo = seedPhoto("house-lifting");
const icon = seedIcon("house-lifting");

export const HOUSE_LIFTING_SLOTS: TemplateSlot[] = [
  {
    type: "hero_gateway",
    name: "Hero",
    data: {
      size: "service",
      backgroundImage: photo("hero", "A red house raised on steel beams"),
      heading: "Elevate Your House To The Next Level",
      body: "Raise your home to create additional space, replace its foundation or improve flood protection.",
      links: [],
      noteHighlight: "",
      noteTail: "",
    },
  },
  {
    type: "feature_grid",
    name: "Why Raise Your Home",
    data: {
      tone: "light",
      eyebrow: "",
      heading: "Why Raise Your Home?",
      items: [
        {
          icon: icon("icon-family"),
          title: "Space To Grow",
          body: "A growing family needing more room",
        },
        {
          icon: icon("icon-custom"),
          title: "Custom Living",
          body: "Create the new, personalized living space you've been dreaming of.",
        },
        {
          icon: icon("icon-income"),
          title: "Income Potential",
          body: "Add a rental suite that helps pay for the renovation itself.",
        },
        {
          icon: icon("icon-storm"),
          title: "Flood & Storm Protection",
          body: "Protect your home and property if you live near water or in a flood-prone area.",
        },
      ],
    },
  },
  {
    type: "text_image",
    name: "More Space, More Reasons To Stay",
    data: {
      tone: "yellow",
      imagePosition: "right",
      eyebrow: "",
      heading: "More Space.\nMore Reasons To Stay",
      body: "<p>Raising your home can create room for a full basement, additional living space or a rental suite while preserving your backyard. Stay in the home and neighborhood you love, with opportunities to improve your foundation and reduce flood risk.</p>",
      buttonLabel: "",
      image: photo("space", "A house raised above its new foundation"),
    },
  },
  ...MADISON_SLOTS,
  {
    type: "cta_banner",
    name: "Talk To Us",
    data: {
      background: "yellow",
      eyebrow: "",
      heading: "Talk To Us",
      subtext:
        "Curious whether lifting or raising makes sense for your home? Reach out for a free site visit.",
      buttonLabel: "Get Expert Advice",
      buttonLink: "/residential/get-expert-advice",
      secondButtonLabel: "",
      secondButtonLink: "",
    },
  },
];
