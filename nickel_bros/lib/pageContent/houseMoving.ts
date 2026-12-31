import type { TemplateSlot } from "../pageTemplates";
import { MADISON_SLOTS, page, seedIcon, seedPhoto } from "./shared";

/**
 * The House Moving page, as the drawing has it. Every value is an ordinary
 * field of an ordinary library section, so each one stays editable from the
 * page editor once the page exists.
 */

const photo = seedPhoto("house-moving");
const icon = seedIcon("house-moving");

export const HOUSE_MOVING_SLOTS: TemplateSlot[] = [
  {
    type: "hero_gateway",
    name: "Hero",
    data: {
      size: "service",
      backgroundImage: photo("hero", "A house on a barge"),
      heading: "The Home You Value. Wherever Life Takes You",
      body: "We safely move your house so it can be reused instead of being torn down and sent to the landfill.",
      links: [],
      noteHighlight: "",
      noteTail: "",
    },
  },
  {
    type: "feature_grid",
    name: "Why Move A House",
    data: {
      tone: "light",
      eyebrow: "WHY MOVE A HOUSE",
      heading: "People Move Houses\nFor Different Reasons",
      items: [
        {
          icon: icon("icon-rezoned"),
          title: "The Land Is Rezoned",
          body: "The lot is now set for multi-family or commercial use, but the house doesn’t have to be lost.",
        },
        {
          icon: icon("icon-saving"),
          title: "Saving A House",
          body: "A house set for demolition gets a second life on someone else’s lot.",
        },
        {
          icon: icon("icon-room"),
          title: "Making Room",
          body: "Shifting the house sideways or back frees up space for a second home or a lot split.",
        },
        {
          icon: icon("icon-spot"),
          title: "A Better Spot",
          body: "Move the house away from flooding or a busy road to a safer place on the same property.",
        },
      ],
    },
  },
  {
    type: "service_cards",
    name: "Buying A House To Move",
    data: {
      style: "steps",
      columns: "three",
      tone: "white",
      eyebrow: "",
      heading: "Buying A House To Move? Pick The House First",
      subheading:
        "Choosing the house, then fitting it to your property, gives you the best result. From offer to move-in",
      buttonLabel: "Browse Homes For Sale",
      buttonAction: page("/residential/home-listing"),
      buttonTone: "yellow",
      cards: [
        {
          image: photo("step-1", "A house on the road, ready to move"),
          title: "Make An Offer",
          body: "Once you submit an offer, our team assesses your property and moving route before confirming acceptance.",
        },
        {
          image: photo("step-2", "A moving truck beside a house"),
          title: "Arrange Permits & Site Plans",
          body: "Work with your local authority to obtain building approvals. Our team coordinates the moving permits required for relocation.",
        },
        {
          image: photo("step-3", "A house lifted onto beams"),
          title: "Prepare Your Site",
          body: "Arrange site preparation with your contractor, following the access and clearance requirements provided by our team.",
        },
        {
          image: photo("step-4", "A house on a trailer, on its way"),
          title: "Move Your Home",
          body: "We transport your home to your property and position it for foundation work.",
        },
        {
          image: photo("step-5", "A house being set down on its foundation"),
          title: "Lower Onto The Foundation",
          body: "Once your contractor completes the foundation, we return to lower your home into place.",
        },
        {
          image: photo("step-6", "A finished home on its new foundation"),
          title: "Complete Connections & Final Work",
          body: "Connect utilities and complete the work and inspections needed before you move in. Then enjoy your new home.",
        },
      ],
    },
  },
  ...MADISON_SLOTS,
  {
    type: "checklist_panel",
    name: "Can Your Home Be Moved",
    data: {
      image: photo("ask", "A house lifted on cribbing"),
      heading: "Wondering If Your Home Can Be Moved?",
      body: "Tell us about your home and where you’d like it to go. Our team can assess feasibility and support the next steps.",
      items: [
        { text: "Origin address of the house" },
        { text: "Destination address of the house" },
        { text: "Photos of the house" },
        { text: "Drawings of the house (if you don’t have these, that’s okay)" },
        {
          text: "Existing foundation design (for example, slab on grade, crawl space or basement height)",
        },
        {
          text: "Proposed foundation design (for example, slab on grade, crawl space or basement height)",
        },
      ],
      buttonLabel: "Get Expert Advice",
      buttonAction: page("/residential/get-expert-advice"),
    },
  },
];
