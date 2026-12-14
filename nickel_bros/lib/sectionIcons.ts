import {
  BadgeCheck,
  BarChart3,
  Columns2,
  GalleryHorizontalEnd,
  Images,
  Mail,
  Search,
  Image,
  LayoutGrid,
  Link2,
  List,
  ListChecks,
  Map,
  Megaphone,
  MessageCircleQuestion,
  Milestone,
  Send,
  PanelBottom,
  PanelTop,
  Quote,
  RectangleHorizontal,
  Tags,
  Type,
} from "lucide-react";
import { SectionDef } from "./sections";

/**
 * A glyph per layout, so a list of sections can be read by shape before it
 * is read by label.
 *
 * Keyed by the section's wireframe rather than its type: two sections that
 * draw the same shape should carry the same mark, and a new section type
 * that reuses an existing wireframe gets its icon for free.
 */
export const SECTION_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  hero: PanelTop,
  split: Columns2,
  cards: LayoutGrid,
  checklist: ListChecks,
  logos: BadgeCheck,
  studies: GalleryHorizontalEnd,
  tags: Tags,
  cta: Megaphone,
  band: RectangleHorizontal,
  bullets: List,
  photolist: Image,
  stats: BarChart3,
  links: Link2,
  statement: Quote,
  map: Map,
  search: Search,
  grid: LayoutGrid,
  form: Mail,
  gallery: Images,
  richtext: Type,
  gateway: PanelTop,
  timeline: Milestone,
  duo: Columns2,
  quote: Quote,
  carousel: GalleryHorizontalEnd,
  faq: MessageCircleQuestion,
  mail: Send,

  /* The two globals draw nothing of their own, so they are named here
     rather than given a wireframe they would never use. */
  header: PanelTop,
  footer: PanelBottom,
};

/**
 * Which entry of `SECTION_ICONS` a section uses.
 *
 * A key rather than the component itself: looking the component up at the
 * point of use keeps it a plain table read, which is what React's compiler
 * needs to see rather than a function that returns a component.
 */
export function sectionIconKey(def?: SectionDef): string {
  if (def?.type === "header" || def?.type === "footer") return def.type;
  return def?.thumb && def.thumb in SECTION_ICONS ? def.thumb : "richtext";
}
