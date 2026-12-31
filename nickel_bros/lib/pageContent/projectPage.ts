import type { TemplateSlot } from "../pageTemplates";
import { page, seedPhoto } from "./shared";

/**
 * A Residential project page, as the drawing has it, filled with the Madison
 * Park Mansion. Every value is a field of a library section, so another
 * project is this page saved under a new name and edited.
 */

const photo = seedPhoto("project");
const legacy = seedPhoto("legacies");

export const PROJECT_PAGE_SLOTS: TemplateSlot[] = [
  {
    type: "hero_gateway",
    name: "Hero",
    data: {
      size: "project",
      backgroundImage: photo("hero", "The mansion on its barge, off Seattle"),
      heading: "The Mansion That \nRefused to Disappear",
      body: "In 2015, a 500-ton piece of Seattle history was scheduled for the wrecking ball. Instead, it went for a swim.",
      links: [{ label: "Watch the Move", action: { mode: "page", href: "#film" } }],
      noteHighlight: "",
      noteTail: "",
    },
  },
  {
    type: "film_stats",
    name: "Film",
    data: {
      image: photo("film", "Still from the video of the 1923 mansion move"),
      kicker: "Watch the Move",
      title: "Madison Park → Bainbridge Island",
      durationLabel: "Video",
      playAction: { mode: "page", href: "" },
      stats: [
        { label: "Built", value: "1923" },
        { label: "Square feet", value: "6,200" },
        { label: "Moved by water", value: "500 tons" },
        { label: "Brick and stone", value: "4 bed · 6 bath" },
      ],
    },
  },
  {
    type: "story_split",
    name: "The House",
    data: {
      tone: "cream",
      imagePosition: "right",
      heading: "The House",
      chips: [
        { label: "6,200 sq. ft." },
        { label: "Built 1923" },
        { label: "4 bed · 6 bath" },
        { label: "Solid brick & stone" },
      ],
      body: "A 6,200-square-foot mansion in Seattle's Madison Park neighborhood. Built in 1923. Four bedrooms, six baths, solid brick and stone. Once rebuilt for $6 million. By 2015, slated for demolition. We saw something else: a home too well-built to lose.",
      image: photo("house", "The mansion before the move"),
    },
  },
  {
    type: "story_split",
    name: "The Move",
    data: {
      tone: "sage",
      imagePosition: "left",
      heading: "The Move",
      body: "The entire 500-ton structure traveled by water, across Lake Washington, through the Ballard Locks, and out across Puget Sound, to a new foundation on Bainbridge Island. Not lifted onto a truck. Floated.",
      route: [
        { label: "Lake Washington" },
        { label: "Ballard Locks" },
        { label: "Puget Sound" },
        { label: "Bainbridge Island" },
      ],
      image: photo("hero", "The mansion floating on its barge"),
    },
  },
  {
    type: "story_split",
    name: "The Outcome",
    data: {
      tone: "ink",
      imagePosition: "right",
      heading: "The Outcome",
      body: "It arrived intact. It found new owners. It sold for $850,000, a fraction of what building something like it from scratch would cost today, if you even could.",
      beforeLabel: "Once rebuilt for",
      beforeValue: "$6M",
      afterLabel: "Sold for",
      afterValue: "$850K",
      image: photo("outcome", "The mansion on its new foundation"),
    },
  },
  {
    type: "photo_cta",
    name: "Every Home We Move",
    data: {
      image: photo("house", "A mansion lifted by crane"),
      heading: "That's The Story Behind Every Home We Move",
      body: "Not just saving a structure, but saving what took generations to build, and handing it to someone who gets to call it home for a fraction of what \"new\" would cost.",
      buttonLabel: "See Our Moving Legacies",
      buttonAction: page("/residential/moving-legacies"),
    },
  },
  {
    type: "legacy_grid",
    name: "More Homes We've Moved",
    data: {
      eyebrow: "Moving Legacies",
      heading: "More Homes We've Moved",
      typeLabel: "",
      locationLabel: "",
      perPage: "3",
      loadMoreLabel: "Show more",
      loadMoreStyle: "outline",
      moves: [
        {
          image: legacy("r10", "A house raised on cribbing in Sechelt"),
          title: "A New Legacy in Sechelt, BC",
          spotlight: true,
          action: page("/residential/moving-legacies"),
        },
        {
          image: legacy("r11", "Our crew with the UBC Old Fire Hall"),
          title: "UBC's Historic Old Fire Hall",
          spotlight: false,
          action: page("/residential/heritage-building-relocation"),
        },
        {
          image: legacy("r08", "A house on a barge in Everett"),
          title: "A Landmark Move in Everett, WA",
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
