"use client";

import React from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

import { MotionScope } from "./SiteContext";

import {
  DURATION,
  EASE,
  RISE,
  clearRailStepper,
  setRailStepper,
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
  smooth = true,
  enabled = true,
  refreshKey,
}: {
  children: React.ReactNode;
  /** The element that scrolls, when it is not the window. */
  scroller?: HTMLElement | null;
  /** Smooth scrolling. Only the window gets it; a panel does not need it. */
  smooth?: boolean;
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
    const useSmooth = smooth && !scroller;
    const withScroller = <T extends object>(trigger: T) =>
      scroller ? { ...trigger, scroller } : trigger;

    /*
     * Smooth scrolling.
     *
     * A wheel tick normally jumps the page a fixed number of pixels, and
     * everything tied to scroll position jumps with it. Lenis turns that
     * jump into a short glide, which is the difference between a timeline
     * that slides past and one that stutters past.
     *
     * It must share GSAP's clock. Two independent loops reading and
     * writing scroll position in the same frame is exactly the tug of war
     * this file avoids elsewhere, so Lenis's own RAF is off, GSAP's ticker
     * drives it, and lag smoothing is off because it would let GSAP
     * silently skip the frames Lenis is interpolating across.
     */
    const lenis = useSmooth
      ? new Lenis({
          duration: 1.05,
          /* Steep at first, flat at the end: it answers immediately and then
         settles, rather than drifting on after the hand has stopped. */
          easing: (t: number) => 1 - Math.pow(1 - t, 3),
          wheelMultiplier: 1,
          /* A phone's own scrolling is already smooth and already physical;
         replacing it with ours only makes it feel laggy. */
          syncTouch: false,
        })
      : null;

    const drive = (time: number) => lenis?.raf(time * 1000);

    /* Moving whatever is doing the scrolling, through whoever owns it:
       Lenis on the site, the panel itself in the editor. */
    const scrollTo = (y: number) => {
      if (lenis) lenis.scrollTo(y);
      else if (scroller) scroller.scrollTo({ top: y, behavior: "smooth" });
      else window.scrollTo({ top: y, behavior: "smooth" });
    };

    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(drive);
      gsap.ticker.lagSmoothing(0);
    }

    /** The rows this mount claimed, so it can hand them back on teardown. */
    const rails: HTMLElement[] = [];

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
      /* 2 — The rails: the section holds still, the row goes by      */
      /* ---------------------------------------------------------- */
      root.querySelectorAll<HTMLElement>('[data-nb="rail"]').forEach((rail) => {
        const section = rail.closest("section");
        if (!section) return;

        const overflow = () => rail.scrollWidth - rail.clientWidth;
        if (overflow() <= 40) return; // nothing to travel

        /*
         * The section is pinned and the scroll is spent on the row.
         *
         * Without the pin the row is tied to the section going past, so
         * by the time you are looking at it, it has already moved — you
         * arrive at the middle of a timeline and never see its first
         * card. Pinned, the section stops in the middle of the screen,
         * each card comes along in turn, and the page carries on only
         * once the last one has been seen.
         *
         * The scroll distance is exactly the row's own overflow, so the
         * wheel and the row move one for one. That is also what makes
         * the arrows honest: while the section is pinned, scrolling the
         * page moves nothing but the row, so an arrow can simply scroll
         * the page by one card.
         */
        rail.dataset.driven = "true";

        const trigger = ScrollTrigger.create(
          withScroller({
            trigger: section,
            start: "center center",
            end: () => "+=" + Math.max(overflow(), 1),
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              rail.scrollLeft = self.progress * overflow();
            },
            onRefresh: (self) => {
              rail.scrollLeft = self.progress * overflow();
            },
          })
        );

        setRailStepper(rail, (delta) => {
          /* One for one with the page while pinned, so this reads as the
             row moving and nothing else. Clamped to the pinned stretch
             so the last press cannot shove the page past the section. */
          const from = trigger.scroll();
          const to = Math.min(
            trigger.end,
            Math.max(trigger.start, from + delta)
          );
          if (to === from) return;
          scrollTo(to);
        });
        rails.push(rail);
      });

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
      /* The row was positioned by hand rather than by a tween, so
         reverting the context does not put it back. */
      rails.forEach((rail) => {
        clearRailStepper(rail);
        delete rail.dataset.driven;
        rail.scrollLeft = 0;
      });
      if (lenis) {
        gsap.ticker.remove(drive);
        gsap.ticker.lagSmoothing(500, 33); // GSAP's own default, restored
        lenis.destroy();
      }
    };
  }, [enabled, scroller, smooth, refreshKey]);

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
