"use client";

import React from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { DURATION, EASE, RISE } from "@/lib/motion";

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
      /* 2 — The rails: scroll the page, the row moves               */
      /* ---------------------------------------------------------- */
      root.querySelectorAll<HTMLElement>('[data-nb="rail"]').forEach((rail) => {
        const section = rail.closest("section");
        if (!section) return;

        const overflow = () => rail.scrollWidth - rail.clientWidth;
        if (overflow() <= 40) return; // nothing to travel

        rail.dataset.scrubbed = "true";

        /* Scroll position drives scrollLeft directly, so the row reads as
           part of the page's own movement rather than as a widget that
           happens to slide. The arrows still work: they scroll the same
           element, and the next wheel tick picks up from wherever it is. */
        gsap.fromTo(
          rail,
          { scrollLeft: 0 },
          {
            scrollLeft: () => overflow(),
            ease: EASE.linear,
            scrollTrigger: {
              trigger: section,
              start: "top 85%",
              end: "bottom 15%",
              scrub: 0.8,
              invalidateOnRefresh: true,
              /* How much page scroll moves the row by one pixel. The
                 arrows read it so a press can scroll the page by exactly
                 one card instead of fighting this tween for scrollLeft. */
              onRefresh: (self) => {
                const travel = overflow();
                rail.dataset.scrubRatio = String(
                  travel > 0 ? (self.end - self.start) / travel : 0
                );
              },
            },
          }
        );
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

    return () => ctx.revert();
  }, []);

  return <div ref={scope}>{children}</div>;
}
