/**
 * The site's motion vocabulary, in one place.
 *
 * Durations are grouped by what the motion is for rather than by number,
 * so a hero sequence and a card reveal cannot drift into the same timing
 * by accident — which is how a page ends up with every section entering
 * identically.
 */
export const DURATION = {
  /** Buttons, switches, anything the hand is already on. */
  ui: 0.2,
  /** A card or a row arriving. */
  card: 0.35,
  /** A section announcing itself. */
  section: 0.6,
  /** The hero, and only the hero. */
  overture: 1.1,
} as const;

export const EASE = {
  /** The default: fast out of the gate, long settle. */
  out: "power3.out",
  /** Scroll-linked motion, which must not ease at all or it fights the wheel. */
  linear: "none",
} as const;

/** How far a thing travels when it arrives. Small; this is not a slideshow. */
export const RISE = 28;
