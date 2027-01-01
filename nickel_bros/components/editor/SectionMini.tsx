"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import SectionRenderer from "@/components/site/SectionRenderer";
import { sampleSection } from "@/lib/sections";
import { SitePage } from "@/lib/types";

/**
 * A section drawn small.
 *
 * The section library and the Add section dialog both want to show what a
 * section looks like rather than describe it, and they have to agree: a
 * drawing in one place and a diagram in the other is two answers to the
 * same question. So the picture is made here and both read it.
 *
 * Scaled rather than restyled: the sections are built on container
 * queries, so a narrow tile would lay them out as a phone does and show a
 * layout the desktop site never uses.
 */

/** Width a tile renders at before being scaled down. */
export const STAGE = 1200;

export function SectionMini({
  type,
  live,
  height,
  className = "",
}: {
  type: string;
  /** Content from a page that already uses this section, if one does. */
  live?: Record<string, unknown>;
  /** How tall the tile is. The section is fitted inside it. */
  height: number;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [stageHeight, setStageHeight] = useState(0);

  const section = useMemo(() => {
    const base = sampleSection(type, 0);
    return live ? { ...base, data: live } : base;
  }, [type, live]);

  useEffect(() => {
    const outer = box.current;
    const inner = stage.current;
    if (!outer || !inner) return;

    const observer = new ResizeObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === outer) setWidth(entry.contentRect.width);
        /* The stage is transformed, so contentRect still reports the
           layout height the section would take at full width. */
        else setStageHeight(entry.contentRect.height);
      });
    });
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  /*
   * Fitted, not cropped.
   *
   * Cropping to the tile's width alone showed the top of a section and
   * cut the rest, so a card grid read as one row of cards with their
   * feet missing and every tile looked broken in the same way. Taking
   * the smaller of the two ratios means the whole section is in the
   * tile; a tall one is simply drawn smaller.
   */
  const byWidth = width ? width / STAGE : 0;
  const byHeight = stageHeight ? height / stageHeight : 0;
  const scale = byWidth && byHeight ? Math.min(byWidth, byHeight) : byWidth;

  const drawnW = STAGE * scale;
  const drawnH = stageHeight * scale;
  const left = drawnW && drawnW < width ? Math.round((width - drawnW) / 2) : 0;
  const top = drawnH && drawnH < height ? Math.round((height - drawnH) / 2) : 0;

  return (
    <div
      ref={box}
      aria-hidden
      inert
      style={{ height }}
      className={`relative overflow-hidden bg-[#0f1115] ${className}`}
    >
      <div
        ref={stage}
        className="@container/page pointer-events-none absolute origin-top-left"
        style={{ top, left, width: STAGE, transform: `scale(${scale})` }}
      >
        <SectionRenderer section={section} />
      </div>
    </div>
  );
}

/**
 * The content to draw a tile with.
 *
 * The site's own words beat a placeholder: "We Move Your Heavy Equipment
 * Into Place" is recognisable where "A heading for this block" is not. A
 * section still holding its template copy is passed over in favour of one
 * somebody has written, and a type nobody uses yet falls back to the
 * sample.
 */
export function liveData(
  type: string,
  pages: SitePage[]
): Record<string, unknown> | undefined {
  const found: Record<string, unknown>[] = [];

  pages.forEach((page) => {
    (page.sections ?? []).forEach((section) => {
      if (section.type !== type || !section.data) return;
      if (section.sample) found.push(section.data);
      else found.unshift(section.data);
    });
  });

  return found[0];
}

export default SectionMini;
