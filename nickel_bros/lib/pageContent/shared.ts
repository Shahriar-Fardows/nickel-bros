import type { TemplateSlot } from "../pageTemplates";

/**
 * What the Residential service pages hold in common, so a change to the
 * Madison Park story is one edit and not one per page.
 */

export const page = (href: string) => ({ mode: "page", href });

/** A photograph from `public/seed/residential/<folder>/`. */
export const seedPhoto =
  (folder: string) => (file: string, alt: string) => ({
    url: `/seed/residential/${folder}/${file}.webp`,
    alt,
  });

/** An icon, drawn from an SVG that ships with the page's seed photographs. */
export const seedIcon = (folder: string) => (file: string) => ({
  url: `/seed/residential/${folder}/${file}.svg`,
  alt: "",
});

const madisonPhoto = seedPhoto("house-moving");

/** The Madison Park Mansion: the figures, then the two photographs. */
export const MADISON_SLOTS: TemplateSlot[] = [
  {
    type: "project_spotlight",
    name: "The Madison Park Mansion",
    data: {
      heading: "The Madison \nPark Mansion",
      body: "We moved a 1923 brick and stone mansion by barge across Puget Sound, from Seattle’s Madison Park to Bainbridge Island.",
      buttonLabel: "See Our Moving Legacies",
      buttonAction: page("/residential/moving-legacies"),
      figures: [
        { label: "Total weight", value: "500 tons" },
        { label: "Of living space", value: "6,200 sq ft" },
        { label: "Year built", value: "1923" },
        { label: "Across Puget Sound", value: "By barge" },
      ],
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
          image: madisonPhoto("madison-1", "The mansion on the barge"),
          caption: "The mansion on the barge",
        },
        {
          image: madisonPhoto("madison-2", "The mansion being unloaded"),
          caption: "The mansion being unloaded",
        },
      ],
    },
  },
];
