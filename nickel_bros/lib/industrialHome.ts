import { FileRef } from "./types";

/**
 * The industrial homepage, as the drawing has it.
 *
 * The copy and the photographs of the "Industrial home" template. Each entry
 * is keyed by the template slot's section type and laid over the library's
 * sample, so a field not named here keeps the sample's value. The
 * photographs ship in `public/seed/`, which `fileUrl` serves as they are.
 *
 * Nothing here is a new kind of section. Every slot is one the library
 * already had, in the variant closest to the drawing — the portfolio panel
 * is the call to action in charcoal, the coverage band is the tag list given
 * tiles and ticks, the featured project is the case-study section shown one
 * at a time. Where the drawing asked for something the section could not
 * say, the section learned a field; none of them learned a twin.
 */

const photo = (file: string, alt: string): FileRef => ({
  url: `/seed/industrial/${file}.webp`,
  alt,
});

/* The band's own logos. Eight of them were cut for the front page already
   and are read from there rather than copied, which is also why the two
   bands stay in step when one of them is redrawn. */
const logo = (url: string, name: string) => ({
  name,
  alt: name,
  link: "",
  image: { url, alt: name } as FileRef,
});

const client = (file: string, name: string) =>
  logo(`/seed/industrial/logos/${file}.png`, name);

const shared = (file: string, name: string) =>
  logo(`/seed/home/logos/${file}.png`, name);

/*
 * Where each button goes.
 *
 * The same addresses the header already points at, so a button and the
 * menu item above it agree. Several of these pages are not built yet
 * and answer with the site own missing-page screen, which is the
 * honest result and the one the header gives too.
 *
 * Coverage has no address: the drawing shows the button, and nothing
 * on the site answers to it. It stays plain text until one exists.
 */
const to = (href: string) => ({ mode: "page", href });
const nowhere = { mode: "page", href: "" };

export const INDUSTRIAL_HOME: Record<string, Record<string, unknown>> = {
  hero_gateway: {
    heading: "Engineering Complexity Into Solutions",
    headingSize: "medium",
    body: "Heavy lifting and specialized transport by land and water",
    /* The photograph carries most of the weight in the drawing: it is set
       at seven tenths over the near-black, which is a thirty per cent
       wash rather than the forty-five a page with an eyebrow needs. */
    overlay: 30,
    backgroundImage: photo("hero", "A heavy-lift ship loading at the port"),
    links: [{ label: "Discuss Your Project", tone: "amber", action: to("/contact-us") }],
  },
  logo_strip: {
    eyebrow: "Trusted by",
    /* The drawing gives the band the label and nothing else, so the
       library's second line is cleared rather than left to show. */
    heading: "",
    layout: "beside",
    background: "ink",
    dividers: false,
    scroll: true,
    logos: [
      shared("united-engineering", "United Engineerings"),
      shared("skylink", "SkyLink"),
      shared("seaspan", "Seaspan"),
      shared("sandvik", "Sandvik"),
      shared("molson-coors", "Molson Coors"),
      shared("pcl", "PCL"),
      client("mcdermott", "McDermott"),
      client("kiewit", "Kiewit"),
      client("ideal-welders", "Ideal Welders"),
      shared("pcl-construction", "PCL Construction"),
      client("bh-installations", "B&H Installations"),
      client("hbh-logistics", "HBH Logistics"),
      client("fortis-bc", "Fortis BC"),
      client("ceva", "CEVA Logistics"),
      client("bc-aviation-museum", "BC Aviation Museum"),
      client("fagioli", "Fagioli"),
    ],
  },
  split_cta: {
    tone: "ink",
    arrangement: "spread",
    imagePosition: "right",
    eyebrow: "Portfolio",
    heading: "10,000+ moves since 1956",
    headingHighlight: "10,000+",
    body: "Explore What Experience Makes Possible",
    note: "Decades of heavy lifting and transport have shaped how we plan and execute complex moves. We combine experience in the field with engineering expertise to develop practical solutions for each project.",
    buttonLabel: "View Our Portfolio",
    buttonAction: to("/industrial/featured-projects"),
    image: photo("portfolio", "A ship loader under tow"),
  },
  service_cards: {
    tone: "ink",
    columns: "four",
    eyebrow: "What we do",
    heading: "Safety. Precision. Integrity.",
    subheading: "",
    buttonLabel: "View Equipment and Capabilities",
    buttonAction: to("/industrial/capabilities"),
    cards: [
      {
        image: photo("service-barge", "A load under tow on a barge"),
        title: "Heavy Barge Transport",
        body: "",
        linkLabel: "Learn more",
        action: to("/industrial/heavy-barge-transport"),
      },
      {
        image: photo("service-transport", "A heavy load on a highway"),
        title: "Heavy Transport",
        body: "",
        linkLabel: "Learn more",
        action: to("/industrial/heavy-barge-transport"),
      },
      {
        image: photo("service-lift", "A crane setting a structure down"),
        title: "Heavy Lift & Installation",
        body: "",
        linkLabel: "Learn more",
        action: to("/industrial/capabilities"),
      },
      {
        image: photo("service-logistics", "Equipment staged at a yard"),
        title: "Logistic Management",
        body: "",
        linkLabel: "Learn more",
        action: to("/industrial/capabilities"),
      },
    ],
  },
  text_image: {
    tone: "sage",
    imagePosition: "right",
    eyebrow: "Insurance",
    heading: "Covered from lift to set-down",
    body: "<p>Our cargo coverage begins when lifting, lowering, or moving operations commence. It continues until your property is set down at its designated destination.</p>",
    buttonLabel: "View Industrial Coverage",
    buttonAction: nowhere,
    image: photo("insurance", "A conveyor under transport at the water's edge"),
  },
  tag_list: {
    layout: "grid",
    heading: "Coverage types",
    tags: [
      { label: "General Liability" },
      { label: "Umbrella Liability" },
      { label: "Cargo" },
      { label: "Automobile Liability" },
      { label: "Employer's Liability" },
      { label: "Pollution Liability" },
    ],
    note: "Limits are confirmed for each project.",
  },
  map_coverage: {
    layout: "framed",
    tone: "ink",
    eyebrow: "Where we work",
    heading: "North America And Beyond",
    map: {
      url: "/seed/about/map.webp",
      alt: "Map of the Pacific Northwest",
    } as FileRef,
    mapAlt: "Map of the Pacific Northwest",
    mapCaption: "",
    clusters: [],
    blocks: [],
    lead: "National Presence, International Experience",
    leadNote:
      "From our home base in British Columbia, we serve projects across Western Canada and the Pacific Northwest, from Alaska to Oregon and east into the Prairies. Our team has also planned and moved cargo that started at ports overseas. Wherever your project begins, we can manage the move to its final site.",
    buttonLabel: "",
  },
  case_studies: {
    layout: "feature",
    cardSource: "manual",
    eyebrow: "Featured projects",
    heading: "Heavy Equipment And Structures We Moved",
    buttonLabel: "View All Featured Projects",
    buttonAction: to("/industrial/featured-projects"),
    projects: [],
    cards: [
      {
        image: photo("featured", "The Molson Coors move under way"),
        label: "Molson Coors Brewery",
        title: "Molson Coors Montreal",
        summary:
          "A pre-build and roll-in approach solved a low-clearance problem.",
      },
    ],
  },
  testimonials: {
    eyebrow: "Testimonials",
    heading: "What Our Industrial Clients Say",
    showSides: false,
    background: "ink",
    quotes: [
      {
        quote:
          "You did outperform our expectations by reducing transportation time by half of what we were expecting.",
        attribution: "Rock Voyer · Molson Coors Brewery",
        side: "industrial",
      },
    ],
  },
  photo_row: {
    showArrows: true,
    background: "ink",
    photos: [
      { image: photo("photo-1", "A structure under transport"), caption: "" },
      { image: photo("photo-2", "A load on the move at the yard"), caption: "" },
    ],
  },
  contact_form: {
    background: "amber",
    columns: "split",
    eyebrow: "Talk to our team",
    heading: "Got a Heavy Structure That Needs Moving?",
    intro:
      "Tell us about your project. Early engagement creates opportunities we'd be pleased to explore with you.",
    submitLabel: "Send Inquiry",
    delivery: "one",
    then: "message",
    successMessage:
      "Thanks — your enquiry is with the industrial team. We'll come back to you within one business day.",
    formFields: [
      {
        type: "short",
        label: "Contact name",
        width: "half",
        required: true,
        placeholder: "Full name",
      },
      {
        type: "short",
        label: "Company name",
        width: "half",
        required: false,
        placeholder: "Company name",
      },
      {
        type: "email",
        label: "Email address",
        width: "half",
        required: true,
        placeholder: "Preferred contact email",
      },
      {
        type: "phone",
        label: "Phone number",
        width: "half",
        required: false,
        placeholder: "Include country code",
      },
      {
        type: "dropdown",
        label: "Industry",
        width: "half",
        required: false,
        placeholder: "Select",
        options: [
          { label: "Energy" },
          { label: "Mining" },
          { label: "Manufacturing" },
          { label: "Marine and ports" },
          { label: "Construction" },
          { label: "Public infrastructure" },
        ],
      },
      {
        type: "short",
        label: "Origin address",
        width: "half",
        required: false,
        placeholder: "Address or facility name",
      },
      {
        type: "short",
        label: "Destination address",
        width: "half",
        required: false,
        placeholder: "Address or facility name",
      },
      {
        type: "short",
        label: "Dimensions & weight",
        width: "half",
        required: false,
        placeholder:
          "Approximate length x width x height and weight, including units",
      },
      {
        type: "short",
        label: "Target date",
        width: "full",
        required: false,
        placeholder: "Preferred date or timeframe, if known",
      },
      {
        type: "long",
        label: "Project description",
        width: "full",
        required: false,
        placeholder:
          "Describe the cargo, work required, and any known constraints",
      },
    ],
  },
};
