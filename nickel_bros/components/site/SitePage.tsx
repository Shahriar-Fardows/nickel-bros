import React from "react";

import SectionRenderer from "@/components/site/SectionRenderer";
import SiteMotion from "@/components/site/SiteMotion";
import { PageSectionData } from "@/lib/sections";
import type { ItemRecord } from "@/lib/itemPreview";
import { headerOverHero, openingLength } from "@/lib/opening";

/**
 * The shell every public page is drawn in.
 *
 * `@container/page` is what makes this work: the sections size themselves
 * against their container rather than the viewport, which is why the same
 * components fit both the editor's narrow preview and a full browser
 * window without a second set of breakpoints.
 */
export default function SitePage({
  sections,
  header,
  footer,
  side,
  record = null,
  children,
}: {
  sections: PageSectionData[];
  header?: PageSectionData | null;
  footer?: PageSectionData | null;
  /* Which half of the site this page belongs to, as it is stored:
     "industrial", "residential", or "main" for the one page that is
     neither. The stylesheet reads it, because the two halves do not
     draw their header the same way over an opening photograph — the
     industrial drawing stands its menu in a second row, the universal
     home page keeps the single mixed row it has always had. */
  side?: string;
  /*
   * The one project or home an item template is being drawn for.
   *
   * An item template is a single page design that every project in the
   * portfolio is shown through, so the sections carry the layout and
   * the record carries the words. Pages that are not templates pass
   * nothing and the sections never ask.
   */
  record?: ItemRecord | null;
  /* For the one page that is not built out of stored sections: the
     address the site does not hold. It is framed like every other page
     so that a visitor who mistyped a letter is still standing in the
     website, with the way out where they expect it. */
  children?: React.ReactNode;
}) {
  /* The eye icon in the editor was only ever hiding things from the
     editor: nothing took it off the page itself. */
  const shown = sections.filter((section) => !section.hidden);

  /*
   * The opening screen: the header, the hero, and the row of client
   * logos under it when there is one. The design gives those the first
   * screenful exactly — 820 and 127 of a 947-tall frame — so they are
   * laid out together rather than stacked and hoped over.
   *
   * A flex column rather than arithmetic, because the header is not one
   * height: it wraps to two rows below 1100 and three on a phone, and a
   * page that subtracts a guessed 76px is wrong at both. The hero takes
   * whatever is left, which is right at every width.
   */
  const opening = openingLength(shown);

  return (
    <div
      className="@container/page min-h-screen bg-[#0f1115]"
      data-side={side || "main"}
    >
      <SiteMotion>
        {/*
         * The header stays at the top of the window for the whole page,
         * and on a page that opens with a hero it is laid over the
         * photograph rather than standing on a bar of its own — which is
         * how the drawing has it: the first thing on the screen is the
         * picture, edge to edge, with the navigation written on it.
         *
         * Both of those are classes rather than utilities, and the
         * placing is here rather than in the header itself, because the
         * header is also drawn on its own in the editor: pinning it
         * there would leave it floating over whatever is being edited.
         * It also has to sit outside the opening screen, since a sticky
         * element only travels as far as its parent does.
         */}
        {header && (
          <div
            className={
              opening || headerOverHero(shown)
                ? "nb-header-over"
                : "nb-header-stick"
            }
            data-side={side || "main"}
          >
            {/* The header is a stored section, the same one on every
                page of a half, so which half the reader is actually
                on is for the page to say rather than the header. */}
            <SectionRenderer
              section={{ ...header, data: { ...header.data, side } }}
              activeItem={null}
            />
          </div>
        )}

        <div className={opening ? "nb-screen flex flex-col" : undefined}>
          {shown.slice(0, opening).map((section, index) => (
            <SectionRenderer
              key={section.key}
              section={section}
              activeItem={null}
              record={record}
              /* The hero stretches into the leftover; the logo row keeps
                 the height its own contents ask for. */
              grow={index === 0}
            />
          ))}
        </div>

        <main>
          {shown.slice(opening).map((section) => (
            <SectionRenderer
              key={section.key}
              section={section}
              activeItem={null}
              record={record}
            />
          ))}
          {children}
        </main>

        {footer && <SectionRenderer section={footer} activeItem={null} />}
      </SiteMotion>
    </div>
  );
}
