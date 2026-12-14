import SectionRenderer from "@/components/site/SectionRenderer";
import SiteMotion from "@/components/site/SiteMotion";
import { PageSectionData } from "@/lib/sections";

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
  return (
    <div className="@container/page min-h-screen bg-[#0f1115]">
      <SiteMotion>
        {header && <SectionRenderer section={header} activeItem={null} />}

        <main>
          {sections.map((section) => (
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
