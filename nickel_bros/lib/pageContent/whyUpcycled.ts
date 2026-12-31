import type { TemplateSlot } from "../pageTemplates";
import { page, seedPhoto } from "./shared";

/**
 * The Why Upcycled Homes page, as the drawing has it. Every value is a field
 * of a library section, so each stays editable from the page editor.
 */

const photo = seedPhoto("why-upcycled");
const icon = (file: string) => ({
  url: `/seed/residential/why-upcycled/${file}.svg`,
  alt: "",
});

export const WHY_UPCYCLED_SLOTS: TemplateSlot[] = [
  {
    type: "hero_gateway",
    name: "Hero",
    data: {
      size: "service",
      backgroundImage: photo("hero", "A house on a barge"),
      heading: "Well-Built Dream Homes. Sustainable Choices",
      body: "We relocate well-built homes to your property at under half the cost of building new, while reducing demolition waste.",
      links: [],
      noteHighlight: "",
      noteTail: "",
    },
  },
  {
    type: "feature_grid",
    name: "How It Works",
    data: {
      tone: "light",
      columns: "three",
      headingGap: "normal",
      eyebrow: "HOW IT WORKS",
      heading: "Your Next Home, in Three Steps",
      subheading: "",
      items: [
        {
          icon: icon("icon-search"),
          title: "Find Your Home",
          body: "Explore available homes and find one that suits your needs and budget.",
        },
        {
          icon: icon("icon-delivery"),
          title: "Plan the Move",
          body: "Work with our team to confirm site requirements and coordinate relocation.",
        },
        {
          icon: icon("icon-home"),
          title: "Your Home, Delivered",
          body: "We move your home to your property and lower it onto its prepared foundation.",
        },
      ],
      note: "",
    },
  },
  {
    type: "text_image",
    name: "Not Treated Like Garbage",
    data: {
      tone: "yellow",
      variant: "story",
      imagePosition: "right",
      eyebrow: "",
      heading:
        "At Nickel Bros,\nWe Believe Houses Should Not Be Treated Like Garbage",
      body: "<p>Did you know that a 1,600 sq. ft. home represents about 60 trees worth of lumber? That’s roughly equivalent to the amount that one person could recycle in 100 years. Sadly, most houses that need to be removed from a site aren’t recycled; they’re torn down and thrown in a landfill. And each discarded home adds between 60 and 80 tons of building materials to that landfill. At Nickel Bros, we've always believed that houses should be upcycled by moving them to where they can provide warmth and shelter for many years to come. It’s not just a good idea for the environment. It’s a good idea from a financial standpoint.</p>",
      buttonLabel: "",
      image: photo("buy", "A house raised on cribbing"),
    },
  },
  {
    type: "text_image",
    name: "Home Budget",
    data: {
      tone: "cream",
      variant: "story",
      imagePosition: "left",
      eyebrow: "",
      heading: "What Goes \nInto Your \nHome Budget?",
      body: "<p>Your budget includes the home, relocation and lowering onto a prepared foundation, along with permits, site preparation, foundation construction, utility connections, and any repairs or renovations. Our team can clarify what is included in your moving quote so you can plan the remaining work with your contractors.</p>",
      buttonLabel: "",
      image: photo("budget", "A house on a trailer beside the water"),
    },
  },
  {
    type: "intro_cards",
    name: "Why An Upcycled Home",
    data: {
      eyebrow: "WHY AN UPCYCLED HOME",
      heading: "Lasting Quality. Details Worth Keeping",
      body: "Many of our homes feature solid timber, wood floors, and distinctive architectural details that are difficult and costly to reproduce today.",
      cards: [
        {
          image: photo("quality", "A kitchen with wood cabinetry"),
          title: "Quality Materials",
          body: "Look for old-growth Douglas fir framing, solid wood floors and doors, and fir or cedar siding.",
        },
        {
          image: photo("craft", "Leaded glass windows"),
          title: "Distinctive Craftsmanship",
          body: "Discover leaded glass windows, built-in cabinetry, decorative moldings, and carefully crafted exterior details",
        },
      ],
    },
  },
  {
    type: "split_cta",
    name: "Ready To Find Your Home",
    data: {
      tone: "yellow",
      imagePosition: "left",
      eyebrow: "",
      heading: "Ready To Find \nYour Home?",
      body: "Browse what’s available now, or talk to us. We’ll walk you through every step.",
      buttonLabel: "Explore Available Homes",
      buttonAction: page("/residential/home-listing"),
      secondButtonLabel: "Get Expert Advice",
      secondButtonAction: page("/residential/get-expert-advice"),
      image: photo("ready", "Our crew with a house on a trailer"),
    },
  },
];
