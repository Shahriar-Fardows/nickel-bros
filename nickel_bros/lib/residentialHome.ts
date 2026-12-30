import { FileRef } from "./types";

/**
 * The residential homepage, as the drawing has it.
 *
 * The copy and the stock photographs of the "Residential home" template. Each
 * entry is keyed by the template slot's section type and laid over the
 * library's sample, so a field not named here keeps the sample's value. The
 * photographs ship in `public/seed/`, which `fileUrl` serves as they are.
 */

const photo = (file: string, alt: string): FileRef => ({
  url: `/seed/residential/${file}.webp`,
  alt,
});

/* The drawing's own set, as dark silhouettes sized the way it sizes them. */
const logo = (file: string, name: string) => ({
  name,
  alt: name,
  link: "",
  image: { url: `/seed/residential/logos/${file}.svg`, alt: name } as FileRef,
});

const to = { mode: "page" };

export const RESIDENTIAL_HOME: Record<string, Record<string, unknown>> = {
  hero_gateway: {
    eyebrow: "Residential Division",
    heading: "We Move Homes,\nYou Keep The Memories",
    headingSize: "medium",
    body: "We move, lift, and sell homes across\nthe Pacific Northwest.",
    overlay: 35,
    backgroundImage: photo("hero", "A house on the move"),
    links: [
      { label: "Get A Moving Quote", tone: "amber", action: to },
      { label: "Browse Homes For Sale", tone: "outline", action: to },
    ],
  },
  logo_strip: {
    eyebrow: "Trusted by",
    heading: "Leaders Across Industries",
    layout: "beside",
    background: "amber",
    labelSize: "large",
    dividers: false,
    scroll: true,
    logoHeight: 123,
    logos: [
      logo("babcock", "Babcock"),
      logo("fortis-bc", "Fortis BC"),
      logo("hbh-logistics", "HBH Logistics"),
      logo("united-engineering", "United Engineering"),
      logo("pcl", "PCL"),
      logo("kiewit", "Kiewit"),
      logo("ubc", "UBC"),
      logo("i36", "Sandvik"),
      logo("group4", "Molson Coors"),
      logo("i43", "SkyLink"),
      logo("i39", "Heavy lift"),
      logo("i47", "BCAHP"),
      logo("i48", "Heritage BC"),
      logo("i51", "Metro Vancouver"),
      logo("i52", "Port of Everett"),
      logo("i53", "University of Washington"),
      logo("imgs", "MP"),
      logo("lite", "Lite Access"),
      logo("bccsa", "BCCSA"),
      logo("plant", "BC Plant Health"),
      logo("u134", "CHBA BC"),
      logo("fav", "BCTA"),
      logo("u17", "SCRA"),
      logo("isn", "ISNetworld"),
    ],
  },
  news_rail: {
    eyebrow: "In The News",
    heading: "Our Work, Making Headlines",
    items: [
      {
        image: photo("news-barge", "A house on a barge"),
        title: "What Happens When a House Gets Demolished vs. Upcycled",
        linkLabel: "Read More",
        action: to,
      },
    ],
  },
  homes_finder: {
    eyebrow: "Available homes",
    heading: "Find A Home. We'll Move It To Your Land.",
    subheading:
      "Browse upcycled homes ready for delivery across the Pacific Northwest.",
    keywordLabel: "Type keyword",
    filters: ["region", "price", "bedrooms", "advanced"],
    searchLabel: "Search",
    searchAction: to,
    mapImage: photo("map", "Map of the Pacific Northwest"),
    mapCaption: "Pacific Northwest, Montreal & Grand Prairie",
    clusters: [
      { count: "12", x: 21.1, y: 39.04 },
      { count: "7", x: 59.56, y: 57.5 },
      { count: "23", x: 43.97, y: 27.69 },
      { count: "5", x: 87.5, y: 52.88 },
    ],
    featuredLabel: "FEATURED MOVES",
    featured: [
      {
        image: photo("featured-ubc-fire-hall", "UBC's Old Fire Hall"),
        title: "UBC's Historic Old Fire Hall",
        linkLabel: "Learn more",
        action: to,
      },
      {
        image: photo("featured-sechelt", "A home in Sechelt"),
        title: "A New Legacy in Sechelt, BC",
        linkLabel: "Learn more",
        action: to,
      },
      {
        image: photo("featured-sidney", "A waterfront home in Sidney"),
        title: "A Waterfront Move in Sidney, BC",
        linkLabel: "Learn more",
        action: to,
      },
    ],
  },
  service_cards: {
    eyebrow: "What we do",
    heading: "We Move, Lift, Preserve, And Sell Homes",
    subheading:
      "Road, barge, lot, or lift: we handle the move and the engineering behind it.",
    cards: [
      {
        image: photo("service-house-moving", "A house on a trailer"),
        title: "House moving",
        body: "Safely transporting homes over land via hydraulic trailers",
        linkLabel: "Learn more",
        action: to,
      },
      {
        image: photo("news-barge", "A heritage building on a barge"),
        title: "Heritage Building Relocation",
        body: "Preserving architectural history by carefully moving vintage buildings to new sites.",
        linkLabel: "Learn more",
        action: to,
      },
      {
        image: photo("service-house-lifting", "A house raised on cribbing"),
        title: "House lifting",
        body: "Elevating houses to create ground clearance or protect against floods.",
        linkLabel: "Learn more",
        action: to,
      },
      {
        image: photo("service-consulting", "Engineers reviewing plans"),
        title: "Consulting",
        body: "Consulting services with professional engineering staff for official plans and permits.",
        linkLabel: "Learn more",
        action: to,
      },
    ],
  },
  split_cta: {
    eyebrow: "why recycled homes?",
    heading: "Quality Up-Cycled Home",
    body: "Better quality, half the cost!",
    buttonLabel: "Learn More",
    imagePosition: "left",
    image: photo("why-recycled", "A recycled home"),
  },
  legacy_carousel: {
    eyebrow: "FEATURED MOVE",
    heading: "Moving Legacies Since 1956",
    buttonLabel: "See Our Moving Legacies",
    buttonAction: to,
    items: [
      {
        image: photo("featured-sechelt", "The UBC Old Fire Hall in transit"),
        title: "A Historic UBC Firehall Finds a New Home",
        body: "We relocated UBC's Old Fire Hall, a landmark from 1926, to a new site.",
        tags: [
          { label: "Heritage Relocation" },
          { label: "Built 1926" },
          { label: "Moved November 2024" },
        ],
      },
      {
        image: photo("legacy-2", "A mansion on a barge"),
        title: "The Mansion That Refused to Disappear",
        body: "In 2015, a 500-ton piece of Seattle history was scheduled for the wrecking ball. Instead, it went for a swim.",
        tags: [],
      },
      {
        image: photo("legacy-3", "A heavy-lift move"),
        title: "2010",
        body: "Industrial scale reached, with 10,040 completed projects and a modernized fleet.",
        tags: [],
      },
      {
        image: photo("legacy-4", "The Nickel family"),
        title: "Today",
        body: "A third generation of the Nickel family leads the company, with a unified platform to match.",
        tags: [],
      },
    ],
  },
  testimonials: {
    eyebrow: "Client Voice",
    heading: "What Homeowners Say",
    showSides: false,
    background: "bone",
    quotes: [
      {
        quote:
          "We decided to replace the failing rock and mortar foundation in our home, originally built in 1910. We will always be thankful for working with Nickel Bros on this job. We highly recommend this company.",
        attribution: "Margie and Sonny Stolsig · Residential Homeowners",
        side: "residential",
      },
    ],
  },
  photo_row: {
    layout: "framed",
    showArrows: true,
    background: "bone",
    photos: [
      { image: photo("photo-1", "A home being moved"), caption: "" },
      { image: photo("photo-2", "A home being lifted"), caption: "" },
    ],
  },
  cta_banner: {
    eyebrow: "Get started",
    heading: "Ready To Make A Move?",
    subtext: "",
    buttonLabel: "Browse Homes For Sale",
    background: "ink",
    secondButtonLabel: "Get Expert Advice",
  },
};
