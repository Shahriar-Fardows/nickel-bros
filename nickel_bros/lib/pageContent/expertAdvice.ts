import type { TemplateSlot } from "../pageTemplates";
import { seedIcon, seedPhoto } from "./shared";

/**
 * The Residential Get Expert Advice page: the enquiry form on cream, then a
 * yellow panel of ways to ring or write beside a photograph. The form is the
 * ordinary Contact form section, so its fields, inbox and routing are edited
 * in the page editor like any other.
 */

const photo = seedPhoto("expert-advice");
const icon = seedIcon("expert-advice");

export const EXPERT_ADVICE_SLOTS: TemplateSlot[] = [
  {
    type: "contact_form",
    name: "Enquiry form",
    data: {
      eyebrow: "TALK TO OUR TEAM",
      heading: "Get Expert Advice",
      intro:
        "Whether you’re looking for a home, have one to move, or just have a question, we’re happy to help.",
      formFields: [
        { type: "short", label: "Name", placeholder: "Your full name", width: "half", required: true },
        { type: "email", label: "Email", placeholder: "Your email address", width: "half", required: true },
        { type: "phone", label: "Phone", placeholder: "Your phone number", width: "half", required: false },
        {
          type: "dropdown",
          label: "How Can We Help?",
          placeholder: "Select an option",
          width: "half",
          required: true,
          options: [
            { label: "Buying an upcycled home" },
            { label: "Moving my house" },
            { label: "Lifting or raising my house" },
            { label: "Moving a heritage building" },
            { label: "Consulting and engineering" },
            { label: "Something else" },
          ],
        },
        { type: "short", label: "Location", placeholder: "City, State / Province", width: "full", required: false },
        {
          type: "long",
          label: "Message",
          placeholder: "Tell us about your plans, questions and preferred timeline.",
          width: "full",
          required: true,
        },
      ],
      submitLabel: "Send Inquiry",
      delivery: "one",
      inbox: "enquiries@nickelbros.com",
      then: "message",
      successMessage:
        "Thank you. Your enquiry is with our team, and somebody will come back to you shortly.",
      saveSubmissions: true,
      spamProtection: true,
      background: "cream",
      columns: "split",
    },
  },
  {
    type: "contact_panel",
    name: "Prefer to Call",
    data: {
      heading: "Prefer to Call?",
      imagePosition: "right",
      lines: [
        { label: "Unified", value: "1-866-920-BROS(2767)", kind: "phone", featured: true, icon: icon("icon-phone") },
        { label: "Greater Vancouver", value: "1-866-813-9430", kind: "phone", icon: icon("icon-phone") },
        { label: "Vancouver Island", value: "1-866-320-2268", kind: "phone", icon: icon("icon-phone") },
        { label: "Washington", value: "1-866-920-2767", kind: "phone", icon: icon("icon-phone") },
        { label: "Email Us", value: "enquiries@nickelbros.com", kind: "email", icon: icon("icon-email") },
      ],
      image: photo("call", "A house being moved on a heavy trailer"),
    },
  },
];
