"use client";

import React from "react";
import { usePathname } from "next/navigation";

import SiteSkeleton from "./SiteSkeleton";

/** What the side switch shouts when it is pressed. */
export const SIDE_SWITCH = "nb:side-switch";

/**
 * Says a side switch has been pressed, unless it points where we are.
 *
 * A window event rather than a prop or a context: the header is built
 * fresh on every page, and the thing that has to outlive the crossing
 * is mounted in the root layout, the one place that does not come
 * down between pages.
 */
export function crossing(href: string, from: string) {
  if (!href || href === from) return;
  window.dispatchEvent(new CustomEvent(SIDE_SWITCH));
}

/** Long enough to read as a move, short enough not to be a wait. */
const LEAST = 420;
/** The fade out, which has to finish before the veil is taken away. */
const LEAVING = 220;
/** Nothing here is worth trapping somebody behind. */
const GIVE_UP = 6000;

/**
 * The screen between the two halves of the site.
 *
 * Industrial and Residential are not two pages so much as two
 * versions of the whole site, and swapping one for the other in a
 * single frame reads as a glitch rather than as a move. This lays the
 * page's own shape over the top while the crossing happens and takes
 * it away once the new address is live.
 *
 * It holds for a moment even when the next page is already in hand,
 * because a flash that is gone before it registers is worse than no
 * flash at all — and it waits for the address to actually change, so
 * a slow page is covered for as long as it takes rather than for a
 * guessed number of milliseconds.
 *
 * Only the side switch raises it. Every other link goes straight
 * through, which is what a link within one half should do.
 */
export default function SideVeil() {
  const path = usePathname();
  const [state, setState] = React.useState<"up" | "leaving" | null>(null);
  const from = React.useRef("");
  const at = React.useRef(0);

  React.useEffect(() => {
    const press = () => {
      from.current = window.location.pathname;
      at.current = Date.now();
      setState("up");
    };
    window.addEventListener(SIDE_SWITCH, press);
    return () => window.removeEventListener(SIDE_SWITCH, press);
  }, []);

  /* Down once the address has changed, the rest of the moment served
     first — and down regardless after a few seconds. */
  React.useEffect(() => {
    if (state !== "up") return;

    const drop = () => setState("leaving");
    const landed = path !== from.current;
    const rest = landed
      ? window.setTimeout(drop, Math.max(0, LEAST - (Date.now() - at.current)))
      : 0;
    const giveUp = window.setTimeout(drop, GIVE_UP);

    return () => {
      window.clearTimeout(rest);
      window.clearTimeout(giveUp);
    };
  }, [path, state]);

  /* Taken away only once it has finished fading. */
  React.useEffect(() => {
    if (state !== "leaving") return;
    const gone = window.setTimeout(() => setState(null), LEAVING);
    return () => window.clearTimeout(gone);
  }, [state]);

  if (!state) return null;

  return (
    <div
      className={`nb-veil fixed inset-0 z-[200] ${state === "leaving" ? "is-leaving" : ""}`}
      role="status"
      aria-label="Loading"
    >
      <SiteSkeleton />
    </div>
  );
}
