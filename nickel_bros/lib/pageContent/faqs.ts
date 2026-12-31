import type { TemplateSlot } from "../pageTemplates";
import { page, seedPhoto } from "./shared";

/**
 * The Residential FAQs page, as the drawing has it. Every question is a row
 * of the FAQ section, so adding, editing or reordering them happens in the
 * page editor.
 */

const photo = seedPhoto("faqs");

const QUESTIONS: [string, string][] = [
  [
    "How does buying an upcycled home work?",
    "Browse available homes online and schedule a showing. Our team then works with you on logistics and site planning, and delivers and installs the home by land or barge.",
  ],
  [
    "What does “upcycling” mean?",
    "Upcycling means giving a home a new life instead of demolishing it. We relocate it with its craftsmanship, materials, and character intact, so it keeps providing shelter for years to come.",
  ],
  [
    "Why is an upcycled home more affordable than new construction?",
    "A quality upcycled home typically costs about half what a comparable new build would, including the move.",
  ],
  [
    "What is included in the listed price?",
    "The price includes the house, local delivery, and lowering onto the foundation. It may vary based on final location, site accessibility, utility line work, or barging requirements.",
  ],
  [
    "Is financing available",
    "Yes. We offer project financing on approved credit to bridge the gap when moving a house from one foundation to another.",
  ],
  [
    "Where do you sell and move homes?",
    "We operate across the Pacific Northwest in Greater Vancouver, Vancouver Island, and Washington State, with an office in each region",
  ],
  [
    "Why would someone lift or raise a house?",
    "Common reasons include more ceiling height, an added floor, a better view, or foundation work. Lot moves use a jack-and-skate or jack-and-slide process to shift a building on the same site, for example, to subdivide a property, build an addition, or add a laneway house.",
  ],
  [
    "How long have you been relocating homes and historic structures?",
    "Since 1956, we’ve relocated an estimated 500 historic structures.",
  ],
  [
    "Why don’t listings show bedrooms and bathrooms?",
    "Because you move the home to your own property, where you may add a basement or an extra room, so a bedroom count doesn’t apply the way it does on a typical listing.",
  ],
];

export const FAQS_SLOTS: TemplateSlot[] = [
  {
    type: "hero_gateway",
    name: "Hero",
    data: {
      size: "service_short",
      backgroundImage: photo("hero", "A house on a barge"),
      heading: "Frequently Asked Questions",
      body: "Answers to what buyers ask us most, before they ever reach out.",
      links: [],
      noteHighlight: "",
      noteTail: "",
    },
  },
  {
    type: "faq_accordion",
    name: "Questions",
    data: {
      layout: "residential",
      eyebrow: "FAQ",
      heading: "Questions About Buying and Moving a Home",
      showSides: false,
      questions: QUESTIONS.map(([question, answer]) => ({
        question,
        answer,
        side: "residential",
      })),
      buttonLabel: "",
    },
  },
  {
    type: "split_cta",
    name: "Still Have Questions",
    data: {
      tone: "yellow",
      imagePosition: "right",
      eyebrow: "TALK TO OUR TEAM",
      heading: "Still Have \nQuestions?",
      body: "Tell us what you’re looking for, and we’ll help with the next step.",
      buttonLabel: "Get Expert Advice",
      buttonAction: page("/residential/get-expert-advice"),
      image: photo("talk", "A house on its way to a new lot"),
    },
  },
];
