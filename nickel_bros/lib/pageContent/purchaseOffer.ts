import type { TemplateSlot } from "../pageTemplates";

/**
 * The Residential Purchase Offer form: the offer to purchase a relocated
 * building, set out as the paper form is. Every block, clause and field is
 * data of the offer_form section, so a clause can be reworded or added from
 * the page editor, and the answers arrive as one lead.
 */

const text = (label: string, extra: Record<string, unknown> = {}) => ({
  label,
  type: "text",
  width: "half",
  ...extra,
});

const clause = (label: string) => [
  { label, type: "text", width: "wide" },
  { label: "Removed", type: "text", width: "narrow" },
];

export const PURCHASE_OFFER_SLOTS: TemplateSlot[] = [
  {
    type: "offer_form",
    name: "Purchase offer form",
    data: {
      crumbs: [
        { label: "Home", action: { mode: "page", href: "/residential" } },
        { label: "Home for sale", action: { mode: "page", href: "/residential/home-listing" } },
        { label: "Purchase offer form" },
      ],
      heading: "Purchase Offer Form",
      logo: {
        url: "/seed/residential/purchase-offer/logo.webp",
        alt: "Nickel Bros",
      },
      printLabel: "Print",
      title: "OFFER TO PURCHASE",
      blocks: [
        {
          kind: "fields",
          heading: "",
          subheading: "",
          rules: "none",
          fields: [
            { label: "Date of offer", type: "date", width: "half" },
            text("Prepared by"),
            text("The Purchaser(s)", { sends: "name", required: true }),
            text("Mailing Address"),
            text("Fax"),
            text("Cell"),
            { label: "Email Address", type: "email", width: "half", sends: "email", required: true },
            { label: "Telephone", type: "phone", width: "half", sends: "phone" },
          ],
        },
        {
          kind: "fields",
          heading: "For the proposed purchase of the building known as:",
          subheading: "",
          rules: "both",
          fields: [
            text("Reference"),
            text("Job"),
            text("Previously located at:"),
            text("Presently located at:"),
            text("To be delivered to (the new site)", { width: "third", boxed: true }),
            text("For the price of $", {
              width: "third",
              boxed: true,
              note: "(plus applicable taxes and utility fees)",
            }),
            text("Deposit Amount $", {
              width: "third",
              boxed: true,
              note: "(Not less than 5% of list price)",
            }),
            { label: "Check with offer", type: "checkbox" },
            { label: "Mailed", type: "checkbox" },
            { label: "Destination site directions & map", type: "checkbox" },
            { label: "Destination site drawing with placement of house on lot", type: "checkbox" },
          ],
        },
        {
          kind: "fields",
          heading: "Payable on the following terms and subject to the following conditions.",
          subheading: "Subject to Nickel Bros:",
          rules: "bottom",
          numbered: true,
          fields: [
            ...clause("Establishing a suitable moving route to the proposed new site."),
            ...clause("Approving the accessibility and positioning plan on the proposed new site."),
            ...clause("Additional condition"),
            ...clause("Additional condition"),
          ],
          footnote:
            "Nickel Bros. agrees to have its subjects removed within 10 working days of the date of this offer.",
        },
        {
          kind: "fields",
          heading: "Subject to the “Purchaser(s)”",
          subheading: "",
          rules: "none",
          numbered: true,
          fields: [
            ...clause("Condition"),
            ...clause("Condition"),
            ...clause("Condition"),
            ...clause("Condition"),
            {
              label: "The “Purchaser(s)” agrees to have their subject clauses removed by noon (Date)",
              type: "date",
              width: "full",
            },
          ],
        },
        {
          kind: "notice",
          notice:
            "<p>If either party does not have their subject clauses removed by the specified times, this agreement becomes null and void. Any and all deposits will be returned forthwith, less costs incurred. The area manager must approve any extension to the subject removal dates. Contracts must be signed within 7 days of the “Purchaser’s” subject removal date to complete on this Offer to Purchase.</p><p>The “Purchaser” understands and agrees that if a conditional back-up offer is placed on the said building, the “Purchaser” still has until the subject removal date to complete on this “Offer to Purchase”. If an accepted unconditional offer is placed on the said building, the purchaser has 2 working days to complete contracts on this Offer to Purchase. If the “Purchaser” does not complete on this offer within 2 working days, the unconditional offer will take precedence over this offer.</p><p>Additional costs incurred by Nickel Bros. to perform a property inspection, route check, and/or to obtain utility estimates are the responsibility of the “purchaser” and will be deducted from the deposit.</p>",
        },
        {
          kind: "fields",
          heading: "",
          subheading: "",
          rules: "none",
          divided: true,
          fields: [
            { label: "Date", type: "date", width: "half" },
            { label: "Date", type: "date", width: "half", officeUse: true },
            text("Purchaser’s Signature:", { placeholder: "Type your full name" }),
            text("NB Signature (accepted)", { officeUse: true, placeholder: "For Nickel Bros" }),
            text("Purchaser’s Signature:", { placeholder: "Type your full name" }),
          ],
        },
      ],
      submitLabel: "Submit Offer",
      inbox: "enquiries@nickelbros.com",
      successMessage:
        "Thank you. Your offer has been sent to Nickel Bros, and we will be in touch.",
    },
  },
];
