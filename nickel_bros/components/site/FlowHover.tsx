"use client";

import React from "react";

/**
 * Which edge the pointer crossed, handed to the stylesheet.
 *
 * The flood itself is CSS — a pseudo-element that slides under the
 * label. The one thing a stylesheet cannot know is where the pointer
 * came from, and that is the whole difference between a wipe, which
 * always starts on the left, and something that behaves like it has
 * been pushed: it enters where you entered and carries on out the way
 * you left.
 *
 * One listener for the entire site rather than a handler per button.
 * Most of these buttons are drawn on the server and there are a few
 * hundred of them.
 */
const OUT = "101%";

function edge(el: HTMLElement, x: number, y: number): [string, string] {
  const box = el.getBoundingClientRect();
  const gaps = [x - box.left, box.right - x, y - box.top, box.bottom - y];
  const nearest = gaps.indexOf(Math.min(...gaps));
  if (nearest === 0) return [`-${OUT}`, "0"];
  if (nearest === 1) return [OUT, "0"];
  if (nearest === 2) return ["0", `-${OUT}`];
  return ["0", OUT];
}

export default function FlowHover() {
  React.useEffect(() => {
    /* A finger has no "where from", and on a touch screen :hover
       sticks after the tap. Nothing to do there. */
    if (!window.matchMedia("(hover: hover)").matches) return;

    const put = (event: PointerEvent) => {
      const target = event.target as Element | null;
      const button = target?.closest?.("[data-flow]") as HTMLElement | null;
      if (!button) return;

      /* pointerover and pointerout also fire crossing between the
         label and the arrow inside the same button. Those are not
         arrivals, and acting on them makes the flood jump. */
      const other = event.relatedTarget as Node | null;
      if (other && button.contains(other)) return;

      const [x, y] = edge(button, event.clientX, event.clientY);
      button.style.setProperty("--nb-flow-x", x);
      button.style.setProperty("--nb-flow-y", y);
    };

    document.addEventListener("pointerover", put);
    document.addEventListener("pointerout", put);
    return () => {
      document.removeEventListener("pointerover", put);
      document.removeEventListener("pointerout", put);
    };
  }, []);

  return null;
}
