import type { TemplateSlot } from "./pageTemplates";

/**
 * The About page, as the drawing has it: copy, photographs and the choices
 * that make each library section look like its frame. Every value here is
 * an ordinary field of an ordinary section, so each one stays editable
 * from the page editor once the page exists.
 */

const photo = (file: string, alt: string) => ({
  url: `/seed/about/${file}.webp`,
  alt,
});
const page = (href: string) => ({ mode: "page", href });

export const ABOUT_SLOTS: TemplateSlot[] = [
  {
    type: "hero_gateway",
    name: "Hero",
    data: {
      size: "banner",
      headingSize: "medium",
      backgroundImage: photo("hero", "A house on the move"),
      heading: "Since 1956.",
      body: "Two brothers started by moving houses. Generations later, we bring the same care and expertise to every structure we move.",
      links: [],
      noteHighlight: "",
      noteTail: "",
    },
  },
  {
    type: "section_heading",
    name: "Our Story Heading",
    data: {
      eyebrow: "OUR STORY",
      heading: "Founded By Two Brothers",
      subheading: "",
      background: "white",
      bottomSpace: "tight",
    },
  },
  {
    type: "service_cards",
    name: "Our Story",
    data: {
      style: "story",
      eyebrow: "",
      heading: "",
      subheading: "",
      cards: [
        {
          image: photo("story1", "Henry and Richard Nickel"),
          title: "The beginning",
          body: "Our founder, Henry Nickel, came to British Columbia working for a Manitoba house moving firm that wanted to expand into Western Canada. In 1956, he and his brother Richard bought the BC operation and founded Nickel Bros House Moving Ltd.",
          linkLabel: "",
          action: { mode: "page" },
        },
        {
          image: photo("story2", "An early Nickel Bros move"),
          title: "The standard they set",
          body: "Early on, our founders set three values: high ethical standards, conscientious social responsibility, and honesty in business. Those values still run our company today.",
          linkLabel: "",
          action: { mode: "page" },
        },
      ],
    },
  },
  {
    type: "section_heading",
    name: "Timeline Heading",
    data: {
      eyebrow: "Our Timeline",
      heading: "From House Moving to \nIndustrial Scale",
      subheading: "",
      background: "ink",
      bottomSpace: "tight",
    },
  },
  {
    type: "story_timeline",
    name: "Timeline",
    data: {
      heading: "",
      buttonLabel: "",
      yearSize: "medium",
      background: "ink",
      milestones: [
        {
          image: photo("tl1", "Moving a house, 1956"),
          year: "1956",
          title: "Nickel Bro start moving house",
          body: "",
        },
        {
          image: photo("tl2", "A house on the road"),
          year: "1980",
          title: "Jeremy Nickle BC's housing market",
          body: "",
        },
        {
          image: photo("tl3", "A regional move"),
          year: "1985",
          title: "Regional expansion across Western Canada and the Northwestern US",
          body: "",
        },
        {
          image: photo("tl4", "Industrial cargo"),
          year: "2008",
          title: "Industrial Start Third generation Tim step into leadership roles",
          body: "",
        },
      ],
    },
  },
  {
    type: "section_heading",
    name: "Divisions Heading",
    data: {
      eyebrow: "Residential and Industrial.",
      heading: "Two Divisions. One Standard.",
      subheading:
        "Different loads. The same team and the same standards behind every move.",
      background: "bone",
      bottomSpace: "normal",
    },
  },
  {
    type: "split_cta",
    name: "Residential Division",
    data: {
      tone: "bone",
      arrangement: "spread",
      eyebrow: "",
      heading: "Residential",
      body: "We moved an 8,000-square-foot historic home around the corner. An estimated 500 historic structures relocated since 1956.",
      buttonLabel: "Explore residential",
      buttonAction: page("/residential"),
      image: photo("div-res", "A historic home on the move"),
      imagePosition: "right",
    },
  },
  {
    type: "split_cta",
    name: "Industrial Division",
    data: {
      tone: "amber",
      arrangement: "spread",
      eyebrow: "",
      heading: "Industrial",
      body: "We shipped a 200-ton pressure vessel from Zhongshan, China, to Grande Prairie, Canada. 10,040 completed projects.",
      buttonLabel: "Explore industrial",
      buttonAction: page("/industrial"),
      image: photo("div-ind", "A pressure vessel on a barge"),
      imagePosition: "left",
    },
  },
  {
    type: "impact_panel",
    name: "Our Impact",
    data: {
      eyebrow: "Our Impact",
      heading: "Saving Homes From the Landfill, One Move at a Time",
      body: "We didn't set out to be a green company. We did what we felt was right, and keeping homes out of the landfill came with it.",
      buttonLabel: "See Our Impact",
      buttonAction: page("/impact"),
      figures: [
        {
          title: "60 trees",
          body: "About 60 trees' worth of lumber stays in use with every average-sized home we move.",
        },
        {
          title: "40 to 80 tons",
          body: "40 to 80 tons of building material kept out of the landfill for each home we save.",
        },
        {
          title: "500 historic structures",
          body: "An estimated 500 historic structures relocated since 1956.",
        },
      ],
      image: photo("impact", "The crew beside a house on the move"),
    },
  },
  {
    type: "image_cards",
    name: "Our Values",
    data: {
      eyebrow: "OUR VALUES",
      heading: "Safety. Precision. Integrity.",
      subheading:
        "Three words, one standard, whether we're moving a heritage home or a 2,000-ton piece of industrial cargo.",
      cards: [
        {
          image: photo("val-safety", "A crew at work"),
          title: "Safety",
          body: "Every project, every job site, held to the same standard, no exceptions.",
        },
        {
          image: photo("val-precision", "A load being measured"),
          title: "Precision",
          body: "We plan early, so there are fewer touches to your cargo and fewer gaps between trades.",
        },
        {
          image: photo("val-integrity", "A handshake"),
          title: "Integrity",
          body: "What we promise, we deliver. Honesty in business has been our standard since our founders set it.",
        },
      ],
    },
  },
  {
    type: "testimonials",
    name: "Client Story",
    data: {
      eyebrow: "Client Story",
      heading: "Chosen On Trust",
      showSides: false,
      background: "bone",
      quotes: [
        {
          quote:
            "A few years ago, Sandvik shortlisted us from six to eight companies for a large project moving equipment from China to Vancouver. We were down to the final two. We told their board in Austria how our family does business, and they chose us.",
          attribution: "",
        },
      ],
    },
  },
  {
    type: "stats_band",
    name: "By The Numbers",
    data: {
      layout: "cells",
      eyebrow: "",
      heading: "",
      buttonLabel: "",
      stats: [
        { value: "10,040", label: "Completed projects" },
        { value: "200+ years", label: "of combined leadership" },
        { value: "3,000+", label: "barge deliveries" },
      ],
    },
  },
  {
    type: "credentials_panel",
    name: "Certifications",
    data: {
      eyebrow: "Backed By",
      heading: "Certifications and Commitments",
      panels: [
        {
          title: "Our Certification",
          points: [
            { text: "COR certified." },
            { text: "ISNetworld and Avetta registered." },
          ],
        },
        {
          title: "Our Environmental Commitments",
          points: [
            {
              text: "Engineer-led environmental surveys on projects where they apply.",
            },
            {
              text: "Our fleet goals: vegetable-oil hydraulics in our jacking and moving equipment, a minimum of 20% biodiesel for our heavy haulers, and hybrid fuel across the rest of our fleet.",
            },
          ],
        },
      ],
      image: photo("certs", "Safety certification documents"),
    },
  },
  {
    type: "map_coverage",
    name: "Where We Work",
    data: {
      layout: "framed",
      eyebrow: "Our Reach",
      heading: "Where We Work",
      map: photo("map", "Map of the Pacific Northwest"),
      mapAlt: "Map of the Pacific Northwest",
      mapCaption: "Pacific Northwest, Montreal & Grand Prairie",
      clusters: [
        { count: "12", x: 14.68, y: 15.87 },
        { count: "7", x: 57.77, y: 67.98 },
        { count: "23", x: 49.15, y: 31.83 },
        { count: "5", x: 73.42, y: 85.29 },
      ],
      lead: "The Pacific Northwest, Washington, Idaho, British Columbia, and the Southern Tip of Alaska.",
      leadNote:
        "When the job calls for it we mobilize further. Past projects reach as far as Montreal.",
      blocks: [
        {
          label: "Beyond our equipment",
          text: "Consulting and inspection for clients \nacross Europe and Asia.",
        },
      ],
      buttonLabel: "",
    },
  },
  {
    type: "text_image",
    name: "Our Vision",
    data: {
      tone: "sage",
      eyebrow: "Where We Are Headed",
      heading: "Our Vision",
      body: "<p>Develop more efficient ways of moving oversized residential and industrial loads.</p>",
      image: photo("vision", "A heavy load on the move"),
      imagePosition: "right",
    },
  },
  {
    type: "cta_banner",
    name: "Get Started CTA",
    data: {
      eyebrow: "get started",
      heading: "Want to Work With Us?",
      subtext: "Tell us what needs to move",
      buttonLabel: "Discuss Your Project",
      buttonLink: "/contact",
      secondButtonLabel: "Get Expert Advice",
      secondButtonLink: "/contact",
      secondButtonTone: "white",
      background: "amber",
    },
  },
];
