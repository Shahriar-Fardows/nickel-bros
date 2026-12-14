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

/*
 * Who is allowed to move a horizontal row.
 *
 * On the site the page scroll already drives these rows, so two writers
 * want the same scrollLeft. They are not in conflict if they are added
 * rather than raced: the scroll contributes a base position, the arrows
 * contribute an offset on top of it, and one place writes the sum.
 *
 * The scroll engine registers that writer here when it mounts. An arrow
 * asks through stepRailBy, which returns false when nobody has claimed
 * the row — in the editor, where there is no scroll layer, so the arrow
 * falls back to moving the row itself.
 */
const railSteppers = new WeakMap<Element, (delta: number) => void>();

export function setRailStepper(el: Element, step: (delta: number) => void) {
  railSteppers.set(el, step);
}

export function clearRailStepper(el: Element) {
  railSteppers.delete(el);
}

/** Nudge a row by `delta` pixels. False if nothing owns it. */
export function stepRailBy(el: Element, delta: number): boolean {
  const step = railSteppers.get(el);
  if (!step) return false;
  step(delta);
  return true;
}
