"use client";

import React from "react";
import { Layers, Plus } from "lucide-react";
import { sectionDef } from "@/lib/sections";
import { SECTION_ICONS, sectionIconKey } from "@/lib/sectionIcons";

/**
 * The right-hand panel of an empty page.
 *
 * A blank page has no selected section, so the settings panel has nothing
 * to show — and "Select a section to edit its content" is unhelpful advice
 * on a page with no sections. The same space offers the four layouts almost
 * every page opens with, one click each, with the full library a button
 * away for everything else.
 */

/** The openers. Not a ranking — these are the four a page tends to start with. */
const QUICK = ["hero", "text_image", "feature_grid", "split_cta"];

export default function StartBuilding({
  onAdd,
  onBrowse,
}: {
  onAdd: (type: string) => void;
  onBrowse: () => void;
}) {
  return (
    <div className="space-y-3 px-3 py-4">
      <div>
        <h2 className="text-[13px] font-bold text-slate-900">Start building</h2>
        <p className="mt-0.5 text-[11px] font-normal leading-snug text-slate-500">
          Pick a section to add. You can also browse the full library.
        </p>
      </div>

      <ul className="space-y-1.5">
        {QUICK.map((type) => {
          const def = sectionDef(type);
          if (!def) return null;
          const Icon = SECTION_ICONS[sectionIconKey(def)];

          return (
            <li key={type}>
              <button
                type="button"
                onClick={() => onAdd(type)}
                className="group flex w-full items-center gap-2.5 rounded-[5px] border border-slate-200 bg-white px-2.5 py-2 text-left transition-colors hover:border-[#fca311]/50 hover:bg-[#fffaf1] cursor-pointer"
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-slate-100 text-slate-500 transition-colors group-hover:bg-white group-hover:text-[#b36f06]">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-800">
                    {def.label}
                  </span>
                  <span className="block truncate text-[11px] font-normal text-slate-500">
                    {def.description}
                  </span>
                </span>
                <Plus className="h-3.5 w-3.5 shrink-0 text-slate-300 transition-colors group-hover:text-[#b36f06]" />
              </button>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={onBrowse}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-[5px] bg-[#eef3fa] px-3 py-2 text-xs font-bold text-[#0b4f9e] transition-colors hover:bg-[#e2ebf7] cursor-pointer"
      >
        <Layers className="h-3.5 w-3.5" />
        <span>Browse all sections</span>
      </button>
    </div>
  );
}
