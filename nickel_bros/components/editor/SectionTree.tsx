"use client";

import React, { useState } from "react";
import {
  ChevronRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Layout,
  Globe,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import {
  PageSectionData,
  SectionDef,
  SectionItem,
  repeaterField,
  sectionDef,
} from "@/lib/sections";
import { sectionName } from "@/lib/pageTemplates";
import { SECTION_ICONS, sectionIconKey } from "@/lib/sectionIcons";

/**
 * The page's structure, top to bottom.
 *
 * Header and footer are global: they show here so the page reads as a whole,
 * but they are not reorderable and cannot be deleted from a page.
 */

export default function SectionTree({
  sections,
  selectedKey,
  onSelect,
  onReorder,
  onToggleHidden,
  onDuplicate,
  onRemove,
  onAdd,
  openItem,
  onOpenItem,
  onAddItem,
  onRemoveItem,
  onPickProjects,
  headerId,
  selectedGlobal,
  globalGroups,
  activeGroup,
  onSelectGlobal,
  onSelectGroup,
}: {
  sections: PageSectionData[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
  onReorder: (from: number, to: number) => void;
  onToggleHidden: (key: string) => void;
  onDuplicate: (key: string) => void;
  onRemove: (key: string) => void;
  /** Opens the section library; the new section lands below `after`. */
  onAdd: (after: string | null) => void;
  /** Which repeater row of the selected section is open. */
  openItem: number | null;
  onOpenItem: (key: string, index: number | null) => void;
  onAddItem: (key: string) => void;
  onRemoveItem: (key: string, index: number) => void;
  /** Opens the portfolio picker for a case studies section. */
  onPickProjects: (key: string) => void;

  /** Which header this page uses: the other one is not shown here. */
  headerId: string;
  /** The global open in the panel, if any. */
  selectedGlobal: string | null;
  /** Its field groups, listed as children so an admin can jump straight in. */
  globalGroups: string[];
  activeGroup: string | null;
  onSelectGlobal: (id: string | null) => void;
  onSelectGroup: (name: string) => void;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  /**
   * Which sections show their rows. Separate from selection, so expanding a
   * section to glance at its cards does not change what the panel is editing.
   */
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto custom-scrollbar px-3 py-3">
        <GlobalSlot
          id={headerId}
          label={headerId === "header-residential" ? "Residential Header" : "Header"}
          groupLabel="Header"
          selected={selectedGlobal === headerId}
          groups={selectedGlobal === headerId ? globalGroups : []}
          activeGroup={activeGroup}
          onSelect={onSelectGlobal}
          onSelectGroup={onSelectGroup}
        />

        <div>
          <GroupLabel>Template</GroupLabel>

          {sections.length === 0 && (
            <p className="mt-1 px-1.5 py-1 text-xs font-medium text-slate-400">
              No sections yet
            </p>
          )}

          <ul className="mt-1 space-y-0.5">
            {sections.map((section, index) => {
              const def = sectionDef(section.type);
              const selected = section.key === selectedKey;
              const repeater = repeaterField(def, section.data);
              const linked = repeater?.kind === "portfolio";
              const rows: SectionItem[] = repeater
                ? Array.isArray(section.data[repeater.name])
                  ? (section.data[repeater.name] as SectionItem[])
                  : []
                : [];
              const isExpanded = Boolean(expanded[section.key]);
              const noun = repeater?.itemNoun ?? "item";

              return (
                <li key={section.key}>
                <div
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverIndex(index);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null) onReorder(dragIndex, index);
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  className={`group relative flex items-center gap-1.5 rounded-[5px] px-1.5 py-1.5 transition-colors ${
                    selected
                      ? "bg-[#fff4e0] ring-1 ring-[#fca311]/40"
                      : "hover:bg-slate-100"
                  } ${section.hidden ? "opacity-60" : ""} ${
                    overIndex === index && dragIndex !== null && dragIndex !== index
                      ? "ring-1 ring-slate-300"
                      : ""
                  } ${dragIndex === index ? "opacity-50" : ""}`}
                >
                  <span
                    aria-hidden
                    className="shrink-0 cursor-grab text-slate-300 transition-colors group-hover:text-slate-400 active:cursor-grabbing"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>

                  {/* Only sections that hold rows get a disclosure arrow. */}
                  {repeater ? (
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((e) => ({
                          ...e,
                          [section.key]: !isExpanded,
                        }))
                      }
                      aria-expanded={isExpanded}
                      aria-label={`${isExpanded ? "Collapse" : "Expand"} ${sectionName(
                        section,
                        def?.label,
                        section.type
                      )}`}
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                    >
                      <ChevronRight
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          isExpanded ? "rotate-90" : ""
                        }`}
                      />
                    </button>
                  ) : (
                    <span className="w-5 shrink-0" aria-hidden />
                  )}

                  <button
                    type="button"
                    onClick={() => onSelect(section.key)}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left cursor-pointer"
                  >
                    <TypeIcon def={def} dim={section.hidden} />
                    <span
                      className={`block min-w-0 flex-1 truncate text-[13px] font-semibold ${
                        section.hidden ? "text-slate-400" : "text-slate-800"
                      }`}
                    >
                      {sectionName(section, def?.label, section.type)}
                    </span>
                  </button>

                  {/*
                    A section nobody has touched since the template made it.
                    A dot rather than the word: seven rows each carrying the
                    same chip spends the width the section names need, and
                    the banner above the preview says what the mark means.
                  */}
                  {section.sample && (
                    <span
                      title="Still showing the template's sample content"
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center"
                    >
                      <span className="block h-1.5 w-1.5 rounded-full bg-[#fca311]" />
                      <span className="sr-only">Sample content</span>
                    </span>
                  )}

                  {repeater && !isExpanded && rows.length > 0 && (
                    <span className="shrink-0 tabular-nums text-[11px] font-semibold text-slate-400">
                      {rows.length}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleHidden(section.key)}
                    aria-label={
                      section.hidden
                        ? `Show ${def?.label}`
                        : `Hide ${def?.label}`
                    }
                    aria-pressed={Boolean(section.hidden)}
                    title={section.hidden ? "Hidden on the live page" : "Hide section"}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                  >
                    {section.hidden ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenu(openMenu === section.key ? null : section.key)
                      }
                      aria-label={`More actions for ${def?.label}`}
                      aria-expanded={openMenu === section.key}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </button>

                    {openMenu === section.key && (
                      <div className="absolute right-0 z-30 mt-1 w-36 rounded-md border border-slate-200 bg-white p-1 shadow-lg">
                        <button
                          type="button"
                          onClick={() => {
                            onDuplicate(section.key);
                            setOpenMenu(null);
                          }}
                          className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>Duplicate</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onRemove(section.key);
                            setOpenMenu(null);
                          }}
                          className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* The section's own rows, as children of it. */}
                {repeater && isExpanded && (
                  <ul className="mb-1 ml-[22px] space-y-0.5 border-l border-slate-200 pl-2">
                    {rows.map((row, rowIndex) => {
                      const titleKey = repeater.itemTitleField;
                      const raw = titleKey ? row[titleKey] : undefined;
                      const title =
                        typeof raw === "string" && raw.trim()
                          ? raw.trim()
                          : `Untitled ${noun} ${rowIndex + 1}`;
                      const open = selected && openItem === rowIndex;

                      return (
                        <li
                          key={rowIndex}
                          className={`group/row flex items-center gap-1 rounded-[5px] pl-1 pr-1 transition-colors ${
                            open
                              ? "bg-[#fff4e0] ring-1 ring-[#fca311]/40"
                              : "hover:bg-slate-100"
                          }`}
                        >
                          <GripVertical
                            className="h-3 w-3 shrink-0 text-slate-300"
                            aria-hidden
                          />

                          <button
                            type="button"
                            onClick={() =>
                              onOpenItem(section.key, open ? null : rowIndex)
                            }
                            className="flex min-w-0 flex-1 items-center gap-1.5 py-1 text-left cursor-pointer"
                          >
                            <Check
                              className={`h-3 w-3 shrink-0 ${
                                open ? "text-[#b36f06]" : "text-slate-300"
                              }`}
                              aria-hidden
                            />
                            <span
                              className={`block min-w-0 flex-1 truncate text-xs ${
                                open
                                  ? "font-bold text-slate-900"
                                  : "font-medium text-slate-600"
                              }`}
                            >
                              {title}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(section.key, rowIndex)}
                            aria-label={`Delete ${noun} ${rowIndex + 1}`}
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-600 group-hover/row:text-slate-400 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </li>
                      );
                    })}

                    <li>
                      <button
                        type="button"
                        onClick={() =>
                          linked
                            ? onPickProjects(section.key)
                            : onAddItem(section.key)
                        }
                        disabled={
                          !linked &&
                          repeater.maxItems !== undefined &&
                          rows.length >= repeater.maxItems
                        }
                        className="inline-flex items-center gap-1 rounded-[5px] px-1.5 py-1 text-xs font-semibold text-[#b36f06] transition-colors hover:bg-[#fff4e0] disabled:cursor-default disabled:text-slate-400 disabled:hover:bg-transparent cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        <span>{repeater.addLabel ?? `Add ${noun}`}</span>
                      </button>
                    </li>
                  </ul>
                )}
                </li>
              );
            })}
          </ul>

          {/*
            The library is a dialog, not a dropdown: nine layouts with
            wireframes, categories and search do not fit in a popover, and
            picking a layout is a decision worth a full look.
          */}
          <button
            type="button"
            onClick={() => onAdd(selectedKey)}
            className="mt-1.5 inline-flex items-center gap-1.5 rounded-[5px] px-1.5 py-1.5 text-[13px] font-semibold text-[#b36f06] transition-colors hover:bg-[#fff4e0] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add section</span>
          </button>
        </div>

        <GlobalSlot
          id="footer"
          label="Footer"
          groupLabel="Footer"
          selected={selectedGlobal === "footer"}
          groups={selectedGlobal === "footer" ? globalGroups : []}
          activeGroup={activeGroup}
          onSelect={onSelectGlobal}
          onSelectGroup={onSelectGroup}
        />
      </div>

      <p className="flex items-start gap-2 border-t border-slate-200/80 px-3 py-2.5 text-[11px] leading-snug text-slate-500">
        <Layout className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>
          Drag to reorder. Expand a section to reach the blocks inside it. The
          eye icon hides a section from the live page without deleting it.
        </span>
      </p>
    </div>
  );
}

function TypeIcon({ def, dim }: { def?: SectionDef; dim?: boolean }) {
  const Icon = SECTION_ICONS[sectionIconKey(def)];

  return (
    <Icon
      className={`h-3.5 w-3.5 shrink-0 ${dim ? "text-slate-300" : "text-slate-400"}`}
      aria-hidden
    />
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="px-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
      {children}
    </span>
  );
}

/**
 * Header and footer, edited once and used everywhere.
 *
 * They sit in the tree because that is where an admin looks for them, but
 * they carry a Global tag and no reorder handle: a page cannot move or
 * delete something it shares with every other page. Expanding one lists its
 * blocks, so "change the office addresses" is two clicks rather than a hunt
 * through the panel.
 */
function GlobalSlot({
  id,
  label,
  groupLabel,
  selected,
  groups,
  activeGroup,
  onSelect,
  onSelectGroup,
}: {
  id: string;
  label: string;
  groupLabel: string;
  selected: boolean;
  groups: string[];
  activeGroup: string | null;
  onSelect: (id: string | null) => void;
  onSelectGroup: (name: string) => void;
}) {
  return (
    <div>
      <GroupLabel>{groupLabel}</GroupLabel>

      <div
        className={`mt-1 flex items-center gap-1.5 rounded-[5px] px-1.5 py-1.5 transition-colors ${
          selected
            ? "bg-[#fff4e0] ring-1 ring-[#fca311]/40"
            : "hover:bg-slate-100"
        }`}
      >
        <button
          type="button"
          onClick={() => onSelect(selected ? null : id)}
          aria-expanded={selected}
          aria-label={`${selected ? "Collapse" : "Expand"} ${label}`}
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
        >
          <ChevronRight
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              selected ? "rotate-90" : ""
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() => onSelect(id)}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left cursor-pointer"
        >
          <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
          <span className="block min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-800">
            {label}
          </span>
        </button>

        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
          Global
        </span>
      </div>

      {selected && groups.length > 0 && (
        <ul className="mb-1 ml-[22px] mt-0.5 space-y-0.5 border-l border-slate-200 pl-2">
          {groups.map((name) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => onSelectGroup(name)}
                aria-current={name === activeGroup ? "true" : undefined}
                className={`block w-full truncate rounded-[5px] px-1.5 py-1 text-left text-xs transition-colors cursor-pointer ${
                  name === activeGroup
                    ? "bg-slate-100 font-bold text-slate-900"
                    : "font-medium text-slate-600 hover:bg-slate-100"
                }`}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
