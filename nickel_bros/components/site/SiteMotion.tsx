"use client";

import React from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

import { SiteScope } from "./SiteContext";

import {
  DURATION,
  EASE,
  RISE,
  clearRailStepper,
  setRailStepper,
} from "@/lib/motion";

/**
 * The public site's scroll choreography.
 *
 * It lives outside the section renderers on purpose. Those same components
 * draw the editor's preview, where a heading that waits for a scroll before
 * it appears would be a bug, not a flourish — so the motion is attached
 * from here, by the `data-nb` marks the renderers leave behind, and the
 * editor simply never mounts this.
 *
 * Four moments, not fourteen. The hero, the two rails that run off the
 * edge of the screen, the one statement the page is built around, and the
 * pair of panels. Everything else just appears, which is what most content
 * should do.
 */
export default function SiteMotion({ children }: { children: React.ReactNode }) {
  const scope = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const root = scope.current;
    if (!root) return;

    /* Honour the OS setting rather than guessing: someone who has asked
       for less motion has asked for less motion. */
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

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
    const lenis = new Lenis({
      duration: 1.05,
      /* Steep at first, flat at the end: it answers immediately and then
         settles, rather than drifting on after the hand has stopped. */
      easing: (t: number) => 1 - Math.pow(1 - t, 3),
      wheelMultiplier: 1,
      /* A phone's own scrolling is already smooth and already physical;
         replacing it with ours only makes it feel laggy. */
      syncTouch: false,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const drive = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(drive);
    gsap.ticker.lagSmoothing(0);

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
            0.5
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
            scrollTrigger: {
              trigger: hero,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        }
      }

      /* ---------------------------------------------------------- */
      /* 2 — The rails: the page scroll carries the row sideways     */
      /* ---------------------------------------------------------- */
      root.querySelectorAll<HTMLElement>('[data-nb="rail"]').forEach((rail) => {
        const section = rail.closest("section");
        if (!section) return;

        const overflow = () => rail.scrollWidth - rail.clientWidth;
        if (overflow() <= 40) return; // nothing to travel

        /*
         * Two things want to move this row: the page scroll, and the two
         * arrows beside it. They are added, not raced. The scroll sets
         * `base`, an arrow moves `nudge`, and this one function writes
         * the sum — so a press moves the row and nothing else, and
         * scrolling on from there carries on from where the press left
         * it instead of yanking it back.
         */
        const nudge = { x: 0 };
        let base = 0;

        const apply = () => {
          const max = overflow();
          rail.scrollLeft = Math.min(max, Math.max(0, base + nudge.x));
        };

        /* The row is written frame by frame from here, so the browser's
           own smooth scrolling must stay out of it. */
        rail.dataset.driven = "true";

        ScrollTrigger.create({
          trigger: section,
          start: "top 85%",
          end: "bottom 15%",
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            base = self.progress * overflow();
            apply();
          },
          onRefresh: (self) => {
            base = self.progress * overflow();
            apply();
          },
        });

        setRailStepper(rail, (delta) => {
          /* Clamped against the row, not against the press, so holding
             the arrow at the end does not build up invisible travel that
             has to be unwound before the row moves back. */
          const max = overflow();
          const target = Math.min(max - base, Math.max(-base, nudge.x + delta));
          gsap.to(nudge, {
            x: target,
            duration: DURATION.section,
            ease: EASE.out,
            overwrite: true,
            onUpdate: apply,
          });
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
            scrollTrigger: { trigger: el, start: "top 80%" },
          });
        });

      /* ---------------------------------------------------------- */
      /* 4 — The two panels, each from its own side                  */
      /* ---------------------------------------------------------- */
      root.querySelectorAll<HTMLElement>('[data-nb="panel"]').forEach((el, i) => {
        gsap.from(el, {
          xPercent: i === 0 ? -6 : 6,
          opacity: 0,
          duration: DURATION.section,
          ease: EASE.out,
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });
    }, scope);

    return () => {
      ctx.revert();
      gsap.ticker.remove(drive);
      gsap.ticker.lagSmoothing(500, 33); // GSAP's own default, restored
      rails.forEach(clearRailStepper);
      lenis.destroy();
    };
  }, []);

  /* The class is the site saying "motion lives here". CSS-only motion —
     the drifting logo row — hangs off it, so the editor, which draws the
     same components without this wrapper, stays still and stays
     clickable. */
  return (
    <div ref={scope} className="nb-motion">
      <SiteScope>{children}</SiteScope>
    </div>
  );
}
