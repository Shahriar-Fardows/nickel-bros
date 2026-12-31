import type { TemplateSlot } from "../pageTemplates";
import { page, seedPhoto } from "./shared";

/**
 * The Residential Winners page: the developers who made relocation part of
 * their plans, then a panel for each reader it matters to. The three
 * spotlight cards carry the drawing's placeholder wording, ready to be
 * replaced with real developers in the page editor.
 */

const photo = seedPhoto("winners");

const SPOTLIGHT = {
  image: photo("spotlight", "A historic house on a barge"),
  eyebrow: "Developer Name",
  title: "Project Name",
  facts: [
    { label: "Why they chose relocation", value: "Why they chose relocation" },
    { label: "The outcome", value: "What was preserved" },
    { label: "Location", value: "Vancouver" },
  ],
};

export const WINNERS_SLOTS: TemplateSlot[] = [
  {
    type: "hero_gateway",
    name: "Hero",
    data: {
      size: "tall",
      backgroundImage: photo("hero", "A house on a heavy transport trailer"),
      heading: "Making Room For What’s Next.\nKeeping Buildings In Use",
      body: "New development can also give an existing building a future. Meet the developers who have worked with Nickel Bros to make relocation and reuse part of their plans.",
      links: [
        { label: "Explore the Projects", tone: "amber", action: page("/residential/moving-legacies") },
        { label: "Discuss Your Property", tone: "outline", action: page("/residential/get-expert-advice") },
      ],
      noteHighlight: "",
      noteTail: "",
    },
  },
  {
    type: "text_image",
    name: "A choice worth recognizing",
    data: {
      variant: "audience",
      tone: "cream",
      imagePosition: "left",
      eyebrow: "",
      heading: "A Choice Worth Recognizing.\nBuilding The Future. Preserving What Matters.",
      body: "<p>The developers featured here saw a future for the buildings on their sites. Working with Nickel Bros, they made relocation part of their redevelopment plans.</p><p>We recognize their contribution to keeping buildings in use, preserving valuable materials, and creating opportunities beyond the original site.</p>",
      image: photo("recognition", "A historic building being moved, in an old newspaper photograph"),
    },
  },
  {
    type: "spotlight_cards",
    name: "Developer spotlights",
    data: {
      heading: "Developer Spotlights",
      cards: [SPOTLIGHT, SPOTLIGHT, SPOTLIGHT],
    },
  },
  {
    type: "text_image",
    name: "For municipalities",
    data: {
      variant: "audience",
      tone: "sage",
      imagePosition: "left",
      eyebrow: "FOR MUNICIPALITIES",
      heading: "Existing Buildings. New Housing Possibilities.",
      body: "<p>Building relocation can support municipal housing and waste-reduction goals by keeping usable homes in service, creating opportunities for affordable housing, and preserving architectural character.</p><p>When the conversation starts early, there is more room to explore how an existing building could become part of a community’s future.</p>",
      image: photo("municipalities", "A relocated house raised on cribbing in a forest"),
    },
  },
  {
    type: "text_image",
    name: "For communities",
    data: {
      variant: "audience",
      tone: "white",
      imagePosition: "right",
      eyebrow: "FOR COMMUNITIES",
      heading: "A Building’s Value Can Continue",
      body: "<p>An existing building can carry useful materials, distinctive craftsmanship, and local history. Relocation gives it an opportunity to continue serving people in a new location, whether as a home or a community space.</p>",
      image: photo("communities", "Two crew members in front of a house being moved"),
    },
  },
  {
    type: "text_image",
    name: "For First Nations",
    data: {
      variant: "audience",
      tone: "charcoal",
      imagePosition: "left",
      eyebrow: "FOR FIRST NATIONS",
      heading: "Supporting Community Priorities",
      body: "<p>Relocated buildings may offer opportunities for housing, community facilities, or other uses identified by each Nation. Nickel Bros can work with your team to explore suitable buildings, site requirements, and transport options.</p>",
      buttonLabel: "Get Expert Advice",
      buttonAction: page("/residential/get-expert-advice"),
      image: photo("first-nations", "A relocated house above the shoreline"),
    },
  },
  {
    type: "text_image",
    name: "Before demolition",
    data: {
      variant: "audience",
      tone: "amber",
      imagePosition: "right",
      eyebrow: "",
      heading: "Before Demolition, Explore The Possibilities",
      body: "<p>If you see a building slated for demolition that deserves a second life, let us know. If you’re a developer considering relocation, we’re happy to talk it through.</p>",
      buttonLabel: "Get Expert Advice",
      buttonAction: page("/residential/get-expert-advice"),
      image: photo("explore", "Crew members working beneath a house on a heavy trailer"),
    },
  },
];
