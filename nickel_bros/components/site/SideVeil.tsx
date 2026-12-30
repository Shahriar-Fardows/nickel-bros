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

/**
 * How long the next page gets to arrive before anything is drawn.
 *
 * Next fetches the other half before it is asked for, so the crossing
 * is usually over by now and the reader never sees a thing. Covering
 * an instant move is worse than not covering it: the screen goes dark
 * and comes back for no reason anybody watching could name.
 */
const PATIENCE = 180;
/** Once it is up, long enough to be read rather than blinked. */
const LEAST = 300;
/** The fade out, which has to finish before the veil is taken away. */
const LEAVING = 220;
/** Nothing here is worth trapping somebody behind. */
const GIVE_UP = 6000;

/**
 * The screen between the two halves of the site.
 *
 * Industrial and Residential are not two pages so much as two
 * versions of the whole site, and swapping one for the other over a
 * slow line leaves the reader on a dead page wondering whether the
 * press landed. This lays the page's own shape over the top while
 * that is happening and takes it away once the new address is live.
 *
 * It is a cover for a wait, not an effect: nothing is drawn unless
 * the wait is real. Once it is drawn it stays until the address
 * actually changes rather than for a guessed number of milliseconds.
 *
 * Only the side switch raises it. Every other link goes straight
 * through, which is what a link within one half should do.
 */
export default function SideVeil() {
  const path = usePathname();
  const [state, setState] = React.useState<"up" | "leaving" | null>(null);
  const from = React.useRef("");
  const at = React.useRef(0);
  const due = React.useRef(0);

  React.useEffect(() => {
    const press = () => {
      from.current = window.location.pathname;
      window.clearTimeout(due.current);
      /* Held back rather than shown. If the page lands first the
         effect below throws this away and nothing is ever drawn. */
      due.current = window.setTimeout(() => {
        at.current = Date.now();
        setState("up");
      }, PATIENCE);
    };
    window.addEventListener(SIDE_SWITCH, press);
    return () => {
      window.removeEventListener(SIDE_SWITCH, press);
      window.clearTimeout(due.current);
    };
  }, []);

  /* Landed inside the grace: call off a veil that was still waiting,
     which is every crossing the reader does not have to wait for. */
  React.useEffect(() => {
    if (path !== from.current) window.clearTimeout(due.current);
  }, [path]);

  /* Up: down once the address has changed, the rest of the moment
     served first — and down regardless after a few seconds. */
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
