import type { TemplateSlot } from "../pageTemplates";
import { page, seedPhoto } from "./shared";

/**
 * The Moving Legacies page, as the drawing has it. The featured story and
 * every move in the grid are rows of ordinary sections, so adding a move is
 * adding a row in the page editor.
 */

const photo = seedPhoto("legacies");

export const MOVING_LEGACIES_SLOTS: TemplateSlot[] = [
  {
    type: "section_heading",
    name: "Our Moving Legacies",
    data: {
      align: "center",
      eyebrow: "",
      heading: "Our Moving Legacies",
      subheading:
        "Historic homes, heritage buildings, and everyday houses we’ve moved since 1956.",
      background: "white",
      bottomSpace: "normal",
    },
  },
  {
    type: "featured_moves",
    name: "Featured Move",
    data: {
      eyebrow: "FEATURED MOVE",
      slides: [
        {
          image: photo("feat", "The Madison Park Mansion on a barge"),
          heading: "The Mansion \nThat Refused \nTo Disappear",
          body: "In 2015, a 500-ton piece of Seattle history was scheduled for the wrecking ball. Instead, it went for a swim.",
          buttonLabel: "Read The Full Story",
          action: page("/residential/moving-legacies"),
        },
      ],
    },
  },
  {
    type: "legacy_grid",
    name: "More Moving Legacies",
    data: {
      heading: "More Moving Legacies",
      typeLabel: "Type of move",
      locationLabel: "Location",
      perPage: "3",
      loadMoreLabel: "Load More Moves",
      moves: [
        {
          image: photo("r10", "A house raised on cribbing in Sechelt"),
          title: "A New Legacy in Sechelt, BC",
          moveType: "House",
          location: "Sechelt, BC",
          spotlight: true,
          action: page("/residential/moving-legacies"),
        },
        {
          image: photo("r11", "Our crew with the UBC Old Fire Hall"),
          title: "UBC's Historic Old Fire Hall",
          moveType: "Heritage",
          location: "Vancouver, BC",
          spotlight: false,
          action: page("/residential/heritage-building-relocation"),
        },
        {
          image: photo("r08", "A house on a barge in Everett"),
          title: "A Landmark Move in Everett, WA",
          moveType: "House",
          location: "Everett, WA",
          spotlight: false,
          action: page("/residential/moving-legacies"),
        },
      ],
    },
  },
  {
    type: "cta_banner",
    name: "Have A Story Like This",
    data: {
      background: "amber_large",
      eyebrow: "",
      heading: "Have a Story Like This?",
      subtext:
        "If you have a home that deserves a second life, we'd love to hear about it.",
      buttonLabel: "Get Expert Advice",
      buttonLink: "/residential/get-expert-advice",
      secondButtonLabel: "",
      secondButtonLink: "",
    },
  },
];
