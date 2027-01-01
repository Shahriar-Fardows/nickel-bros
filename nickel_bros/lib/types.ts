/**
 * Shapes returned by the Nickel Bros API. These mirror the Mongoose models —
 * see server/src/models. Display text is bilingual everywhere
 * (server/src/utils/localized.js).
 */

export interface Localized {
  en: string;
  fr?: string;
}

export interface FileRef {
  media?: string;
  url: string;
  thumbnailUrl?: string;
  alt?: string;
}

export type ContentStatus = "draft" | "published" | "archived";
export type Division = "industrial" | "residential" | "both";

interface Timestamped {
  _id: string;
  id?: string;
  createdAt: string;
  updatedAt: string;
}

interface ContentBase extends Timestamped {
  status: ContentStatus;
  isFeatured: boolean;
  order: number;
  publishedAt?: string;
}

/** The printed spec sheet — free text, because every building differs. */
export interface HouseSpecs {
  dimensions?: string;
  style?: string;
  floors?: string;
  windows?: string;
  heatType?: string;
  roof?: string;
  exterior?: string;
}

export interface CustomField {
  label: string;
  value: string;
}

export interface House extends ContentBase {
  title: Localized;
  slug: string;
  excerpt?: Localized;
  description?: Localized;
  price: number;
  currency: string;
  priceNote?: Localized;
  houseStatus: "available" | "reserved" | "sold" | "moved";
  bedrooms: number;
  bathrooms: number;
  squareFeet: number;
  yearBuilt?: number;
  specs?: HouseSpecs;
  customFields?: CustomField[];
  additionalInfo?: Localized;
  region: string;
  localOffice?: string;
  currentLocation?: {
    line1?: string;
    city?: string;
    province?: string;
    country?: string;
    postalCode?: string;
    /** Map pin. Both absent (or null) means the listing is not on the map. */
    lat?: number | null;
    lng?: number | null;
  };
  thumbnail?: FileRef;
  gallery?: FileRef[];
  videoUrl?: string;
  tourUrl?: string;
  tags?: string[];
  bannerTag?: string | BannerTag;
  viewCount?: number;
}

export interface Project extends ContentBase {
  title: Localized;
  slug: string;
  client: string;
  division: Division;
  sector?: string;
  year?: number;
  /** Where `year` will not do: "2025 to 2026", "Winter 2019". */
  durationText?: string;
  location?: string;
  weightTons?: number;
  thumbnail?: FileRef;
  heroImage?: FileRef;
  gallery?: FileRef[];
  excerpt?: Localized;
  body?: Localized;
  challenge?: Localized;
  solution?: Localized;
  result?: Localized;
  videoUrl?: string;
  isFlagship?: boolean;
  stats?: { label: Localized; value: string }[];
  expertise?: string;
  additionalInfo?: Localized;
  customFields?: CustomField[];
  bannerTag?: string | BannerTag;
  createdBy?: { _id: string; name: string } | string;
}

export interface Post extends ContentBase {
  title: Localized;
  slug: string;
  division: Division;
  excerpt?: Localized;
  /** Long-form article HTML. The Post model calls this `content`. */
  content?: Localized;
  category?: { _id: string; title: Localized; slug: string } | string;
  author?: { _id: string; name: string; avatar?: string } | string;
  authorName?: string;
  thumbnail?: FileRef;
  heroImage?: FileRef;
  tags?: string[];
}

export interface MuseumSection {
  header?: Localized;
  paragraph?: Localized;
  images?: FileRef[];
}

/**
 * Move Museum article. Kept apart from `Post` because the body is
 * section-structured and the museum is browsed by business division.
 */
export interface MuseumProject extends ContentBase {
  title: Localized;
  slug: string;
  description?: Localized;
  body?: Localized;
  business: Division;
  category?: { _id: string; title: Localized; slug: string } | string;
  author?: { _id: string; name: string } | string;
  authorName?: string;
  coverImage?: FileRef;
  sections?: MuseumSection[];
  tags?: string[];
}

export type PageSurface = "main" | "industrial" | "residential";

/**
 * How a page gets its content, which decides what the editor offers.
 * Mirrors PAGE_TYPES in server/src/config/constants.js.
 */
export type PageType =
  | "content"
  | "collection"
  | "item_template"
  | "form"
  | "global";

export interface PageSection {
  key: string;
  type?: string;
  heading?: Localized;
  order?: number;
  /** What this slot is called on this page, e.g. "Trusted By". */
  name?: string;
  /** Still holding the sample copy its template arrived with. */
  sample?: boolean;
  /**
   * The section's own settings, shaped by its entry in the section library.
   * Untyped here on purpose: only that library knows what a given section
   * keeps, and the editor validates it on the way in.
   */
  data?: Record<string, unknown>;
}

/** A page of nickelbros.com, as listed on the Website Pages screen. */
export interface SitePage extends ContentBase {
  title: Localized;
  slug: string;
  /** Live URL path, e.g. `/industrial/impact`. */
  path: string;
  pageType: PageType;
  surface: PageSurface;
  /** Heading the list groups this row under, e.g. "Main site". */
  group?: string;
  subtitle?: Localized;
  thumbnail?: FileRef;
  heroImage?: FileRef;
  sections?: PageSection[];
  /** `global` pages: where the header or footer is used. */
  usageNote?: Localized;
  /** `form` pages: where submissions land. */
  formTarget?: string;
  updatedBy?: { _id: string; name: string } | string;

  /** How the page shows on Google. */
  seo?: {
    metaTitle?: Localized;
    metaDescription?: Localized;
    noIndex?: boolean;
  };

  /** Last URL segment. The full path is the parent's path plus this. */
  handle?: string;
  /** Breadcrumb parent; null means the page sits at the site root. */
  parent?: string | { _id: string; title: Localized; path: string } | null;
  /** Decides which section layouts the editor offers. */
  template?: PageTemplate;
  /** Old paths, written automatically so an edited URL leaves no dead link. */
  redirects?: { from: string; createdAt: string }[];

  social?: {
    image?: FileRef;
    /** Reuse the search listing text instead of the two fields below. */
    useSeoText?: boolean;
    title?: string;
    description?: string;
  };

  visibility?: {
    showInHeader?: boolean;
    /** Menu wording, which may be shorter than the page title. */
    menuLabel?: string;
    showInFooter?: boolean;
    /** Hidden from menus and search, but still opens by direct link. */
    unlisted?: boolean;
  };

  schedule?: {
    mode?: "manual" | "schedule";
    at?: string;
    timezone?: string;
  };
}

/**
 * Which starting point a page was built from. The ones a new page can be
 * created from live in lib/pageTemplates.ts and share these ids; the rest
 * are here because existing pages carry them.
 */
export type PageTemplate =
  | "standard"
  | "service"
  | "resource"
  | "collection"
  | "landing"
  | "legal"
  | "form";

export const PAGE_TEMPLATE_LABELS: Record<PageTemplate, string> = {
  standard: "Standard page",
  service: "Service page",
  resource: "Resource page",
  collection: "Collection page",
  landing: "Landing page",
  legal: "Legal page",
  form: "Form page",
};

/** Badge wording for each page type. */
export const PAGE_TYPE_LABELS: Record<PageType, string> = {
  content: "Content",
  collection: "Collection",
  item_template: "Item template",
  form: "Form",
  global: "Global",
};

export interface Category extends Timestamped {
  title: Localized;
  slug: string;
  type: "post" | "project" | "event" | "house";
  order: number;
  isActive: boolean;
}

/** Logo-strip entry: clients, partners, communities, certifications. */
export interface Client extends ContentBase {
  name: string;
  kind: "client" | "partner" | "community" | "certification";
  division: Division;
  logo?: FileRef;
  logoLight?: FileRef;
  website?: string;
  description?: Localized;
}

export interface BannerTag extends Timestamped {
  title: Localized;
  slug: string;
  buttonColour: string;
  buttonAlpha: number;
  textColour: string;
  textAlpha: number;
  order: number;
  isActive: boolean;
}

export interface TrainingMaterial extends ContentBase {
  title: Localized;
  slug: string;
  description?: Localized;
  type: "document" | "video";
  file?: FileRef;
  videoUrl?: string;
  thumbnail?: FileRef;
  fileSize: number;
}

export interface MediaAsset extends Timestamped {
  url: string;
  thumbnailUrl?: string;
  type: "image" | "video" | "document";
  mimeType: string;
  originalName: string;
  size: number;
  width?: number;
  height?: number;
  alt?: string;
  folder: string;
}

export interface DeliveryZone extends Timestamped {
  name: string;
  code?: string;
  country: string;
  baseFee: number;
  perKmRate?: number;
  includedKm?: number;
  minCharge?: number;
  currency: string;
  isActive: boolean;
  /** What the quote does not cover, one row per exclusion. */
  exclusions?: { text: Localized }[];
  note?: Localized;
  /** Where the region sits on the Map Points map; null until placed. */
  mapPin?: { lat: number; lng: number } | null;
}

/** `[{text:{en:"Ferry"}}, ...]` -> `"Ferry, permits"` for the summary cards. */
export const exclusionsToText = (rows?: { text: Localized }[]): string =>
  (rows ?? [])
    .map((row) => text(row.text))
    .filter(Boolean)
    .join(", ");

/** `"Ferry, permits"` -> the row shape the DeliveryZone model stores. */
export const textToExclusions = (value: string): { text: Localized }[] =>
  value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => ({ text: toLocalized(part) }));

export type LeadType =
  | "general"
  | "quote"
  | "house_inquiry"
  | "consulting"
  | "careers";

export interface Lead extends Timestamped {
  type: LeadType;
  division: Division;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  message?: string;
  status: "new" | "contacted" | "qualified" | "won" | "lost" | "archived";
  assignedTo?: { _id: string; name: string } | string;
  source?: string;
  pageUrl?: string;
  deliveryPostalCode?: string;
}

/** Human labels for the lead `type` enum, used across the dashboard. */
export const LEAD_TYPE_LABELS: Record<string, string> = {
  general: "General enquiry",
  quote: "Quote request",
  house_inquiry: "House enquiry",
  consulting: "Consulting enquiry",
  careers: "Careers enquiry",
};

export interface AdminUser extends Timestamped {
  name: string;
  email: string;
  role: "super_admin" | "admin" | "editor";
  avatar?: string;
  phone?: string;
  isActive: boolean;
  lastLoginAt?: string;
}

export interface DashboardStats {
  houses?: { total?: number; published?: number };
  projects?: { total?: number; published?: number };
  posts?: { total?: number };
  leads?: { total?: number; new?: number };
  [key: string]: unknown;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Read the English side of a bilingual field. */
export const text = (value?: Localized | string | null): string => {
  if (!value) return "";
  return typeof value === "string" ? value : value.en ?? "";
};

/** Wrap a plain string for a bilingual field on write. */
export const toLocalized = (value: string): Localized => ({ en: value });

/** `20971520` -> `20MB`. Sizes come from the server in bytes. */
export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;
  return `${value >= 10 || exponent === 0 ? Math.round(value) : value.toFixed(1)}${units[exponent]}`;
}

/** `2026-06-12T…` -> `12th June,2026`, the format the designs use. */
export function formatDate(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const day = date.getDate();
  const suffix =
    day % 10 === 1 && day !== 11
      ? "st"
      : day % 10 === 2 && day !== 12
        ? "nd"
        : day % 10 === 3 && day !== 13
          ? "rd"
          : "th";
  const month = date.toLocaleString("en-GB", { month: "long" });
  return `${day}${suffix} ${month},${date.getFullYear()}`;
}

/**
 * `formatDate`, except the last few minutes read as "Just now".
 *
 * On a list the admin has just acted on, a date is the one thing it cannot
 * be: they know what day it is, and what they want confirmed is that the
 * row in front of them is the row they made.
 */
export function formatEdited(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const minutes = (Date.now() - date.getTime()) / 60000;
  if (minutes < 0 || minutes >= 5) return formatDate(value);
  return minutes < 1 ? "Just now" : `${Math.floor(minutes)} min ago`;
}

/** `$120,000` from a number + currency code. */
export function formatMoney(
  amount?: number,
  currency = "CAD",
  withCode = false
): string {
  if (amount === undefined || amount === null) return "—";
  const money = new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  })
    .format(amount)
    /* en-CA writes CA$ and US$. The drawing writes a plain dollar
       sign and names the currency after the number, so two homes
       priced in two currencies read as two prices rather than as
       one price and one typo. */
    .replace(/^[A-Z]{2}\$/, "$");
  return withCode ? money + " " + currency : money;
}
