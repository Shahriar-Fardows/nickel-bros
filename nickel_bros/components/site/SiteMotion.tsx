"use client";

import React from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { MotionScope } from "./SiteContext";

import {
  DURATION,
  EASE,
  RISE,
} from "@/lib/motion";

/**
 * The scroll choreography, for the site and for the editor's preview of it.
 *
 * It lives outside the section renderers so the renderers stay about what
 * a section *is*; the motion attaches from here by the `data-nb` marks
 * they leave behind. Both places mount it, because an editor that cannot
 * show you the motion is not showing you the page.
 *
 * Four moments, not fourteen. The hero, the two rails that run off the
 * edge of the screen, the one statement the page is built around, and the
 * pair of panels. Everything else just appears, which is what most content
 * should do.
 */
export default function SiteMotion({
  children,
  scroller = null,
  enabled = true,
  refreshKey,
}: {
  children: React.ReactNode;
  /** The element that scrolls, when it is not the window. */
  scroller?: HTMLElement | null;
  /** Off leaves every section exactly as drawn. */
  enabled?: boolean;
  /** Changes when the content does, so the triggers remeasure. */
  refreshKey?: unknown;
}) {
  const scope = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const root = scope.current;
    if (!root || !enabled) return;

    /* Honour the OS setting rather than guessing: someone who has asked
       for less motion has asked for less motion. */
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    /* A panel that scrolls inside the editor is not the window, and
       ScrollTrigger has to be told which one to watch. */
    const withScroller = <T extends object>(trigger: T) =>
      scroller ? { ...trigger, scroller } : trigger;

    /*
     * The page scrolls the way the browser scrolls it.
     *
     * A smooth-scroll library used to sit here, turning each wheel tick
     * into a short glide. It reads well in a demo and badly under the
     * hand: every scroll arrives a beat after it was asked for, and on a
     * trackpad, which is already smooth, the two curves fight. What it
     * buys is a steadier scrubbed parallax, which is not worth paying
     * for the whole page's responsiveness.
     */


    const ctx = gsap.context(() => {
      /* ---------------------------------------------------------- */
      /* 1 — The hero: the one place that gets a sequence            */
      /* ---------------------------------------------------------- */
      const hero = root.querySelector<HTMLElement>('[data-nb="hero"]');
      if (hero) {
        const photo = hero.querySelector('[data-nb="hero-photo"]');
        const heading = hero.querySelector('[data-nb="hero-heading"]');
        const actions = hero.querySelectorAll('[data-nb="hero-action"]');
        const note = hero.querySelector('[data-nb="hero-note"]');

        const intro = gsap.timeline({
          defaults: { ease: EASE.out, duration: DURATION.overture },
        });

        if (photo) {
          /* The photograph settles rather than enters: it was already
             there, the page just arrived at it. */
          intro.from(photo, { scale: 1.08, duration: 1.6 }, 0);
        }
        if (heading) {
          intro.from(heading, { yPercent: 18, opacity: 0 }, 0.15);
        }
        if (actions.length) {
          intro.from(
            actions,
            { y: 14, opacity: 0, duration: DURATION.card, stagger: 0.08 },
            0.5,
          );
        }
        if (note) {
          intro.from(note, { opacity: 0, duration: DURATION.section }, 0.65);
        }

        /* And on scroll, the photograph lags the page a little. */
        if (photo) {
          gsap.to(photo, {
            yPercent: 12,
            ease: EASE.linear,
            scrollTrigger: withScroller({
              trigger: hero,
              start: "top top",
              end: "bottom top",
              scrub: true,
            }),
          });
        }
      }

      /* ---------------------------------------------------------- */
      /* 3 — The statement the page is built around                  */
      /* ---------------------------------------------------------- */
      root
        .querySelectorAll<HTMLElement>('[data-nb="statement"]')
        .forEach((el) => {
          gsap.from(el, {
            y: RISE,
            opacity: 0,
            duration: DURATION.section,
            ease: EASE.out,
            scrollTrigger: withScroller({
              trigger: el,
              start: "top 80%",
              once: true,
            }),
          });
        });

      /* ---------------------------------------------------------- */
      /* 4 — The two panels, each from its own side                  */
      /* ---------------------------------------------------------- */
      root
        .querySelectorAll<HTMLElement>('[data-nb="panel"]')
        .forEach((el, i) => {
          gsap.from(el, {
            xPercent: i === 0 ? -6 : 6,
            opacity: 0,
            duration: DURATION.section,
            ease: EASE.out,
            scrollTrigger: withScroller({
              trigger: el,
              start: "top 85%",
              once: true,
            }),
          });
        });
    }, scope);

    /*
     * Sections arrive, grow and disappear while the editor is open, and
     * every trigger was measured against the page as it was. Watching the
     * root means nobody has to remember to say so: when the page changes
     * height, the triggers are measured again.
     */
    const measured = requestAnimationFrame(() => ScrollTrigger.refresh());

    let settle = 0;
    const resized = new ResizeObserver(() => {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    });
    resized.observe(root);

    return () => {
      cancelAnimationFrame(measured);
      window.clearTimeout(settle);
      resized.disconnect();
      ctx.revert();
    };
  }, [enabled, scroller, refreshKey]);

  /* The class is the site saying "motion lives here". CSS-only motion —
     the drifting logo row — hangs off it, so the editor, which draws the
     same components without this wrapper, stays still and stays
     clickable. */
  return (
    <div ref={scope} className={enabled ? "nb-motion" : undefined}>
      <MotionScope running={enabled}>{children}</MotionScope>
    </div>
  );
}
