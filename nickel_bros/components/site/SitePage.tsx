import SectionRenderer from "@/components/site/SectionRenderer";
import SiteMotion from "@/components/site/SiteMotion";
import { PageSectionData } from "@/lib/sections";
import { openingLength } from "@/lib/opening";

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
}: {
  sections: PageSectionData[];
  header?: PageSectionData | null;
  footer?: PageSectionData | null;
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
    <div className="@container/page min-h-screen bg-[#0f1115]">
      <SiteMotion>
        <div
          className={opening ? "nb-screen relative flex flex-col" : undefined}
        >
          {/*
           * On a page that opens with a hero the header is laid over the
           * photograph rather than standing on a bar of its own, which is
           * how the drawing has it: the first thing on the screen is the
           * picture, edge to edge, with the navigation written on it.
           *
           * The placing is here rather than in the header because the
           * header is also drawn on its own in the editor, where lifting
           * it out of the flow would leave it floating over the section
           * beneath it with nothing to click.
           *
           * It is a class rather than utilities because the lifting only
           * happens on a page wide enough to hold the header in one row.
           * Wrapped onto three rows on a phone it is 188 tall, and 188 of
           * unbacked white type over a photograph is not a header, it is
           * a stain; there it stands on its own ground as before.
           */}
          {header &&
            (opening ? (
              <div className="nb-header-over">
                <SectionRenderer section={header} activeItem={null} />
              </div>
            ) : (
              <SectionRenderer section={header} activeItem={null} />
            ))}

          {shown.slice(0, opening).map((section, index) => (
            <SectionRenderer
              key={section.key}
              section={section}
              activeItem={null}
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
            />
          ))}
        </main>

        {footer && <SectionRenderer section={footer} activeItem={null} />}
      </SiteMotion>
    </div>
  );
}
