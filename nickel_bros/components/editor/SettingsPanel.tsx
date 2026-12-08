"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  GripVertical,
  Globe,
  Info,
  Link2,
  Lock,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { ApiError, fileUrl } from "@/lib/api";
import { uploadFiles, toFileRef } from "@/lib/upload";
import { FileRef, SitePage } from "@/lib/types";
import {
  FieldDef,
  LinkValue,
  PageSectionData,
  SectionDef,
  SectionItem,
  blankItem,
  fieldGroups,
  groupFields,
  isInlineList,
  repeaterField,
  visible,
} from "@/lib/sections";
import { projectsByIds, useProjects } from "@/lib/portfolio";
import { pageTitleFor, useSitePages } from "@/lib/sitePages";
import { text as localText } from "@/lib/types";
import { ICONS, ICON_GROUPS, IconValue, isUploadedIcon } from "@/lib/icons";

/**
 * The right-hand panel.
 *
 * It renders itself from the section's schema, so a new section type needs a
 * library entry and a renderer — never a bespoke form. Edits land on the
 * section immediately, which is what makes the centre preview live.
 *
 * Two levels: the section, and one block inside it. A block with an icon, a
 * photo and a list of its own does not fit beside the section's own fields,
 * so selecting one swaps the panel rather than nesting a form inside a form.
 */

const INPUT =
  "w-full rounded-[5px] border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/10";

const LABEL = "mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500";

export default function SettingsPanel({
  def,
  section,
  onChange,
  onRemove,
  openItem,
  onOpenItem,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onReorderItems,
  onPickProjects,
  banner,
  heading,
  scopeNote,
  activeGroup,
  extra,
  linked,
  linkSource,
  notice,
  badge,
}: {
  def: SectionDef;
  section: PageSectionData;
  onChange: (field: string, value: unknown) => void;
  onRemove: () => void;
  /** The previewed record's value for each of this section's linked fields. */
  linked?: Record<string, string> | null;
  /** Where linked content is edited, named as the admin knows it. */
  linkSource?: { label: string; href: string };
  /** An amber warning above the fields, e.g. "this reaches every item page". */
  notice?: string;
  /** A word for the panel header: Linked, Form, Collection. */
  badge?: string;
  /** Opens the portfolio picker, which the section tree can open too. */
  onPickProjects: () => void;
  /** Shown above the fields on a global, saying how far an edit reaches. */
  banner?: string;
  /** Overrides the panel title, for globals that are not page sections. */
  heading?: string;
  scopeNote?: string;
  /** A group the tree asked to jump to: opened and scrolled into view. */
  activeGroup?: string | null;
  /** Rendered between the banner and the first group, e.g. a header switch. */
  extra?: React.ReactNode;
  /** Which block of this section is open, if any. */
  openItem: number | null;
  onOpenItem: (index: number | null) => void;
  onAddItem: () => void;
  onUpdateItem: (index: number, field: string, value: unknown) => void;
  onRemoveItem: (index: number) => void;
  onReorderItems: (from: number, to: number) => void;
}) {
  const repeater = repeaterField(def);
  const rows: SectionItem[] =
    repeater && Array.isArray(section.data[repeater.name])
      ? (section.data[repeater.name] as SectionItem[])
      : [];

  /* One block open: its own panel, with the section one step back. */
  if (repeater && openItem !== null && rows[openItem]) {
    return (
      <BlockPanel
        field={repeater}
        row={rows[openItem]}
        index={openItem}
        sectionLabel={def.label}
        onBack={() => onOpenItem(null)}
        onChange={(name, value) => onUpdateItem(openItem, name, value)}
        onRemove={() => onRemoveItem(openItem)}
      />
    );
  }

  return (
    <SectionBody
      key={section.key}
      def={def}
      section={section}
      onChange={onChange}
      onRemove={onRemove}
      onOpenItem={onOpenItem}
      onAddItem={onAddItem}
      onRemoveItem={onRemoveItem}
      onReorderItems={onReorderItems}
      onPickProjects={onPickProjects}
      banner={banner}
      heading={heading}
      scopeNote={scopeNote}
      activeGroup={activeGroup}
      extra={extra}
      linked={linked}
      linkSource={linkSource}
      notice={notice}
      badge={badge}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Section level                                                       */
/* ------------------------------------------------------------------ */

function SectionBody({
  def,
  section,
  onChange,
  onRemove,
  onOpenItem,
  onAddItem,
  onRemoveItem,
  onReorderItems,
  onPickProjects,
  banner,
  heading,
  scopeNote,
  activeGroup,
  extra,
  linked,
  linkSource,
  notice,
  badge,
}: {
  def: SectionDef;
  section: PageSectionData;
  onChange: (field: string, value: unknown) => void;
  onRemove: () => void;
  linked?: Record<string, string> | null;
  linkSource?: { label: string; href: string };
  notice?: string;
  badge?: string;
  onOpenItem: (index: number | null) => void;
  onAddItem: () => void;
  onRemoveItem: (index: number) => void;
  onReorderItems: (from: number, to: number) => void;
  onPickProjects: () => void;
  banner?: string;
  heading?: string;
  scopeNote?: string;
  activeGroup?: string | null;
  extra?: React.ReactNode;
}) {
  const [tab, setTab] = useState(def.tabs?.[0]?.id ?? "");
  /* With tabs, each one is its own panel, grouping only what it holds. */
  const groups = groupFields(
    def.tabs ? def.fields.filter((f) => f.tab === tab) : def.fields
  );
  /* Groups marked `collapsedByDefault` start closed; the rest start open. */
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      fieldGroups(def).map((g) => [
        g.name,
        g.fields.some((f) => f.collapsedByDefault),
      ])
    )
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-2 border-b border-slate-200/80 px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold text-slate-900">
            {heading ?? def.label}
          </h2>
          <p className="truncate text-[11px] font-normal text-slate-500">
            {scopeNote ?? `Section · ${def.description}`}
          </p>
        </div>
        {banner ? (
          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
            Global
          </span>
        ) : badge ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700 ring-1 ring-violet-200">
            <Link2 className="h-2.5 w-2.5" />
            {badge}
          </span>
        ) : null}
      </div>

      {def.tabs && (
        <div className="flex shrink-0 border-b border-slate-200/80">
          {def.tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={`flex-1 px-2 py-2 text-[11px] font-bold transition-colors cursor-pointer ${
                tab === t.id
                  ? "border-b-2 border-[#fca311] text-slate-900"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {/*
          A global reaches further than the screen shows, so it says so before
          the first field rather than after the admin has published.
        */}
        {banner && (
          <p className="m-3 flex items-start gap-2 rounded-[5px] border border-sky-200 bg-sky-50 px-3 py-2.5 text-[11px] leading-snug text-sky-900">
            <Globe className="mt-px h-3.5 w-3.5 shrink-0 text-sky-500" />
            <span>{banner}</span>
          </p>
        )}

        {/*
          Said before the fields rather than after the save: a section of an
          item template reaches every record that uses it, and the panel
          looks exactly like the one that reaches a single page.
        */}
        {notice && (
          <p className="m-3 flex items-start gap-2 rounded-[5px] border-l-2 border-l-amber-400 border-y border-r border-amber-200/70 bg-amber-50/70 px-3 py-2.5 text-[11px] leading-snug text-amber-900">
            <Info className="mt-px h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>{notice}</span>
          </p>
        )}

        {extra}

        {groups.map((group) => {
          /* A group holding linked fields explains itself once, at the top,
             and offers the way out to where those fields are edited. */
          const linkedGroup =
            group.fields.some((f) => f.kind === "linked") && linkSource;

          return (
          <Group
            key={group.name}
            name={group.name}
            count={rowCount(group.fields, section.data)}
            hidden={!group.fields.some((f) => visible(f, section.data))}
            open={!collapsed[group.name] || group.name === activeGroup}
            onToggle={() =>
              setCollapsed((c) => ({ ...c, [group.name]: !collapsed[group.name] }))
            }
            active={group.name === activeGroup}
          >
            {linkedGroup && (
              <p className="flex items-start gap-2 rounded-[5px] border border-violet-200 bg-violet-50/70 px-2.5 py-2 text-[11px] leading-snug text-violet-900">
                <Link2 className="mt-px h-3.5 w-3.5 shrink-0 text-violet-500" />
                <span>
                  {linked
                    ? `These fill in from each record. Edit them in ${linkSource.label}, not here.`
                    : `These fill in from each record. Pick one at the top to see it here, or edit them in ${linkSource.label}.`}
                </span>
              </p>
            )}

            {group.fields.filter((f) => visible(f, section.data)).map((field) =>
              field.kind === "linked" ? (
                <LinkedField
                  key={field.name}
                  field={field}
                  value={linked?.[field.name]}
                  noRecord={!linked}
                />
              ) : field.kind === "portfolio" ? (
                <PortfolioField
                  key={field.name}
                  field={field}
                  ids={
                    Array.isArray(section.data[field.name])
                      ? (section.data[field.name] as string[])
                      : []
                  }
                  onChange={(ids) => onChange(field.name, ids)}
                  onPick={onPickProjects}
                />
              ) : field.kind === "repeater" && field.expand === "inline" ? (
                <InlineRows
                  key={field.name}
                  field={field}
                  rows={
                    Array.isArray(section.data[field.name])
                      ? (section.data[field.name] as SectionItem[])
                      : []
                  }
                  onChange={(next) => onChange(field.name, next)}
                />
              ) : field.kind === "repeater" && isInlineList(field) ? (
                <NestedList
                  key={field.name}
                  field={field}
                  rows={
                    Array.isArray(section.data[field.name])
                      ? (section.data[field.name] as SectionItem[])
                      : []
                  }
                  onChange={(next) => onChange(field.name, next)}
                />
              ) : field.kind === "repeater" ? (
                <RowList
                  key={field.name}
                  field={field}
                  rows={
                    Array.isArray(section.data[field.name])
                      ? (section.data[field.name] as SectionItem[])
                      : []
                  }
                  onOpen={onOpenItem}
                  onAdd={onAddItem}
                  onRemove={onRemoveItem}
                  onReorder={onReorderItems}
                />
              ) : (
                <Field
                  key={field.name}
                  field={field}
                  value={section.data[field.name]}
                  onChange={(v) => onChange(field.name, v)}
                />
              )
            )}
            {linkedGroup && (
              <a
                href={linkSource.href}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-[5px] border border-violet-200 bg-white px-3 py-2 text-[11px] font-bold text-violet-700 transition-colors hover:bg-violet-50"
              >
                <Pencil className="h-3 w-3" />
                <span>Edit this one in {linkSource.label}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </Group>
          );
        })}
      </div>

      {!banner && (
        <div className="border-t border-slate-200/80 px-4 py-3">
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-2 rounded-[5px] px-2 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Remove section</span>
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Block level                                                         */
/* ------------------------------------------------------------------ */

/**
 * One block of a section — a column, a card, a logo.
 *
 * The back arrow is the only way out, so it sits where a browser's would:
 * first thing in the header, before the title it returns from.
 */
function BlockPanel({
  field,
  row,
  index,
  sectionLabel,
  onBack,
  onChange,
  onRemove,
}: {
  field: FieldDef;
  row: SectionItem;
  index: number;
  sectionLabel: string;
  onBack: () => void;
  onChange: (name: string, value: unknown) => void;
  onRemove: () => void;
}) {
  const noun = field.itemNoun ?? "item";
  const groups = groupFields(field.itemFields ?? []);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const titleRaw = field.itemTitleField ? row[field.itemTitleField] : undefined;
  const title =
    typeof titleRaw === "string" && titleRaw.trim()
      ? titleRaw.trim()
      : `Untitled ${noun} ${index + 1}`;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start gap-2 border-b border-slate-200/80 px-3 py-3">
        <button
          type="button"
          onClick={onBack}
          aria-label={`Back to ${sectionLabel} settings`}
          title={`Back to ${sectionLabel}`}
          className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold text-slate-900">{title}</h2>
          <p className="truncate text-[11px] font-normal text-slate-500">
            <span className="capitalize">{noun}</span> · {sectionLabel}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {groups.map((group) => (
          <Group
            key={group.name}
            name={group.name}
            count={rowCount(group.fields, row as Record<string, unknown>)}
            open={!collapsed[group.name]}
            onToggle={() =>
              setCollapsed((c) => ({ ...c, [group.name]: !collapsed[group.name] }))
            }
          >
            {group.fields
              .filter((sub) => visible(sub, row as Record<string, unknown>))
              .map((sub) =>
              sub.kind === "repeater" ? (
                <NestedList
                  key={sub.name}
                  field={sub}
                  rows={Array.isArray(row[sub.name]) ? (row[sub.name] as SectionItem[]) : []}
                  onChange={(next) => onChange(sub.name, next)}
                />
              ) : (
                <Field
                  key={sub.name}
                  field={sub}
                  value={row[sub.name]}
                  onChange={(v) => onChange(sub.name, v)}
                />
              )
            )}
          </Group>
        ))}
      </div>

      {/* Deletes this block only — the section stays. */}
      <div className="border-t border-slate-200/80 px-4 py-3">
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex items-center gap-2 rounded-[5px] px-2 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Remove {noun}</span>
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared chrome                                                       */
/* ------------------------------------------------------------------ */

function Group({
  name,
  count,
  open,
  onToggle,
  children,
  hidden,
  active,
}: {
  name: string;
  count: string | null;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  /** Every field in the group is switched off by another control. */
  hidden?: boolean;
  /** The tree pointed at this group: open it and bring it into view. */
  active?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [active]);

  if (hidden) return null;

  return (
    <section ref={ref} className="border-b border-slate-200/70">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-4 py-2.5 text-left cursor-pointer"
      >
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {name}
          {/* A group of rows carries its count in the heading. */}
          {count !== null && (
            <span className="font-semibold text-slate-400">{" · "}{count}</span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
            open ? "" : "-rotate-90"
          }`}
        />
      </button>

      {open && <div className="space-y-4 px-4 pb-4">{children}</div>}
    </section>
  );
}

/**
 * `CHECKLIST ITEMS · 4` in a group heading, or `CASE STUDIES · 3 of 3` where
 * the limit is the point. Null for groups that hold no rows.
 */
function rowCount(fields: FieldDef[], data: Record<string, unknown>): string | null {
  const list = fields.find(
    (f) => (f.kind === "repeater" || f.kind === "portfolio") && visible(f, data)
  );
  if (!list) return null;
  const value = data[list.name];
  const used = Array.isArray(value) ? value.length : 0;
  return list.showLimit && list.maxItems ? `${used} of ${list.maxItems}` : String(used);
}

/** A short amber note, for the one rule a list cannot show on its own. */
function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-[5px] border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] leading-snug text-amber-900">
      <Info className="mt-px h-3.5 w-3.5 shrink-0 text-amber-500" />
      <span>{children}</span>
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Fields                                                              */
/* ------------------------------------------------------------------ */

function Field({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const text = typeof value === "string" ? value : "";

  switch (field.kind) {
    case "text":
      return (
        <label className="block">
          <span className="mb-1.5 flex items-baseline justify-between">
            <span className={`${LABEL} mb-0`}>{field.label}</span>
            {field.maxLength && <Counter used={text.length} max={field.maxLength} />}
          </span>
          <input
            type="text"
            value={text}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={INPUT}
          />
          <Help field={field} />
        </label>
      );

    case "textarea":
      return (
        <label className="block">
          <span className="mb-1.5 flex items-baseline justify-between">
            <span className={`${LABEL} mb-0`}>{field.label}</span>
            {field.maxLength && <Counter used={text.length} max={field.maxLength} />}
          </span>
          <textarea
            rows={3}
            value={text}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={`${INPUT} resize-y`}
          />
          <Help field={field} />
        </label>
      );

    case "richtext":
      return (
        <div>
          <span className={LABEL}>{field.label}</span>
          <RichText value={text} onChange={onChange} />
          <Help field={field} />
        </div>
      );

    case "slider": {
      const current = typeof value === "number" ? value : (field.min ?? 0);
      return (
        <label className="block">
          <span className="mb-1.5 flex items-baseline justify-between">
            <span className={`${LABEL} mb-0`}>{field.label}</span>
            <span className="text-[11px] font-semibold tabular-nums text-slate-500">
              {current}
              {field.unit}
            </span>
          </span>
          <input
            type="range"
            min={field.min}
            max={field.max}
            step={field.step}
            value={current}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full accent-[#fca311]"
          />
          <Help field={field} />
        </label>
      );
    }

    case "image":
    case "file":
      return (
        <div>
          <span className={LABEL}>{field.label}</span>
          <AssetField
            kind={field.kind}
            value={value as FileRef | null}
            onChange={onChange}
          />
          <Help field={field} />
        </div>
      );

    case "link":
      return (
        <div>
          <span className={LABEL}>{field.label}</span>
          <LinkField value={value as LinkValue} onChange={onChange} />
          <Help field={field} />
        </div>
      );

    case "page":
      return (
        <div>
          <span className={LABEL}>{field.label}</span>
          <PageField value={text} onChange={onChange} />
          <Help field={field} />
        </div>
      );

    case "email":
      return (
        <label className="block">
          <span className={LABEL}>{field.label}</span>
          <input
            type="email"
            value={text}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={INPUT}
          />
          <Help field={field} />
        </label>
      );

    case "chips":
      return (
        <ChipsField
          field={field}
          value={Array.isArray(value) ? (value as string[]) : []}
          onChange={onChange}
        />
      );

    case "toggle":
      return (
        <ToggleField
          label={field.label}
          help={field.help}
          /* Unset means on: see blankSection. */
          value={value === undefined ? true : value === true}
          onChange={onChange}
        />
      );

    case "icon":
      return (
        <div>
          <span className={LABEL}>{field.label}</span>
          <IconField value={value as IconValue} onChange={onChange} />
          <Help field={field} />
        </div>
      );

    case "select": {
      const current = text || field.options?.[0]?.value || "";

      /* A short set of choices sits side by side: all of them are visible,
         and switching is one click rather than open-read-pick. Past three
         the labels stop fitting and a dropdown reads better. */
      if (
        field.display === "segmented" &&
        field.options &&
        field.options.length <= 3
      ) {
        return (
          <div>
            <span className={LABEL}>{field.label}</span>
            <div
              className="grid gap-1.5 rounded-[5px] border border-slate-200 bg-slate-50 p-1"
              style={{
                gridTemplateColumns: `repeat(${field.options.length}, minmax(0, 1fr))`,
              }}
            >
              {field.options.map((option) => {
                const active = current === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onChange(option.value)}
                    aria-pressed={active}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-[4px] px-1.5 py-1.5 font-semibold transition-colors cursor-pointer ${
                      /* Three across a 300px panel is tight; a step down
                         in size keeps the third label whole. */
                      field.options!.length > 2 ? "text-[11px]" : "text-xs"
                    } ${
                      active
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {/* The colour is the choice, so it is shown rather than
                        named: "Yellow" is a word, the chip is the thing. */}
                    {option.swatch && (
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 shrink-0 rounded-[2px] ring-1 ring-inset ring-black/10"
                        style={{ background: option.swatch }}
                      />
                    )}
                    <span className="truncate">{option.label}</span>
                  </button>
                );
              })}
            </div>
            <Help field={field} />
          </div>
        );
      }

      return (
        <label className="block">
          <span className={LABEL}>{field.label}</span>
          <select
            value={current}
            onChange={(e) => onChange(e.target.value)}
            className={`${INPUT} cursor-pointer`}
          >
            {field.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Help field={field} />
        </label>
      );
    }

    // Repeaters are drawn by RowList or NestedList, which own their handlers.
    default:
      return null;
  }
}

/** Over the limit is a warning, not a block — the text is still the user's. */
function Counter({ used, max }: { used: number; max: number }) {
  const over = used > max;
  return (
    <span
      className={`text-[11px] font-semibold tabular-nums ${
        over ? "text-rose-600" : "text-slate-400"
      }`}
    >
      {used} / {max}
    </span>
  );
}

function Help({ field }: { field: FieldDef }) {
  if (!field.help) return null;
  return (
    <span className="mt-1 block text-[11px] font-normal leading-snug text-slate-500">
      {field.help}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Rich text                                                           */
/* ------------------------------------------------------------------ */

function RichText({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const exec = (command: string) => {
    ref.current?.focus();
    document.execCommand(command);
    onChange(ref.current?.innerHTML ?? "");
  };

  return (
    <div className="overflow-hidden rounded-[5px] border border-slate-200">
      <div className="flex items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-1.5 py-1">
        {[
          { cmd: "bold", label: "B", className: "font-bold" },
          { cmd: "italic", label: "I", className: "italic" },
          { cmd: "underline", label: "U", className: "underline" },
        ].map((button) => (
          <button
            key={button.cmd}
            type="button"
            onClick={() => exec(button.cmd)}
            aria-label={button.cmd}
            className={`h-7 w-7 rounded text-xs text-slate-600 transition-colors hover:bg-slate-200 cursor-pointer ${button.className}`}
          >
            {button.label}
          </button>
        ))}
        <span className="mx-1 h-4 w-px bg-slate-300" />
        <button
          type="button"
          onClick={() => {
            const url = window.prompt("Link URL", "https://");
            if (url) {
              ref.current?.focus();
              document.execCommand("createLink", false, url);
              onChange(ref.current?.innerHTML ?? "");
            }
          }}
          aria-label="Insert link"
          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-600 transition-colors hover:bg-slate-200 cursor-pointer"
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        // Set once: re-setting on every keystroke would move the caret.
        dangerouslySetInnerHTML={{ __html: value }}
        className="min-h-[88px] px-3 py-2 text-[13px] leading-relaxed text-slate-800 focus:outline-none"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Assets and links                                                    */
/* ------------------------------------------------------------------ */

function AssetField({
  kind,
  value,
  onChange,
}: {
  kind: "image" | "file";
  value: FileRef | null;
  onChange: (value: FileRef | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /*
   * Dimensions are not on the stored reference, so they are read off the
   * thumbnail once it loads. Worth the detour: "720 × 480" is how an editor
   * tells a hero photo from a logo without opening it.
   */
  const [size, setSize] = useState<string | null>(null);

  const pick = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const [asset] = await uploadFiles([file]);
      if (asset) onChange(toFileRef(asset));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={kind === "image" ? "image/*" : undefined}
        onChange={(e) => void pick(e.target.files)}
        className="hidden"
      />

      <div className="flex items-center gap-2.5 rounded-[5px] border border-slate-200 bg-white p-2">
        <span className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded border border-slate-200/70 bg-slate-100 text-slate-400">
          {kind === "image" && value?.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fileUrl(value.thumbnailUrl || value.url)}
              alt=""
              onLoad={(e) => {
                const img = e.currentTarget;
                setSize(`${img.naturalWidth} × ${img.naturalHeight}`);
              }}
              className="h-full w-full object-cover"
            />
          ) : (
            <FileText className="h-4 w-4" />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold text-slate-800">
            {value?.url
              ? decodeURIComponent(value.url.split("/").pop() ?? "")
              : "Nothing selected"}
          </span>
          <span className="block truncate text-[11px] text-slate-500">
            {value?.url
              ? [size, extensionOf(value.url)].filter(Boolean).join(" · ")
              : `Choose a ${kind}`}
          </span>
        </span>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-busy={busy}
          className="inline-flex h-8 min-w-[76px] shrink-0 items-center justify-center gap-1.5 rounded-[5px] border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <span>{value?.url ? "Replace" : "Choose"}</span>
          )}
        </button>
      </div>

      {error && (
        <span role="alert" className="mt-1 block text-[11px] font-semibold text-rose-600">
          {error}
        </span>
      )}
    </div>
  );
}

/** `JPG` from a stored path, for the line under a file's name. */
function extensionOf(url: string): string {
  const match = /\.([a-z0-9]{2,5})(?:\?|$)/i.exec(url);
  return match ? match[1].toUpperCase() : "";
}

function LinkField({
  value,
  onChange,
}: {
  value: LinkValue | undefined;
  onChange: (value: LinkValue) => void;
}) {
  const current: LinkValue = value ?? { mode: "page" };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5 rounded-[5px] border border-slate-200 bg-slate-50 p-1">
        {(
          [
            { mode: "page", label: "Link to page", Icon: Link2 },
            { mode: "file", label: "Download file", Icon: Download },
          ] as const
        ).map(({ mode, label, Icon }) => {
          const active = current.mode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => onChange({ ...current, mode })}
              aria-pressed={active}
              className={`inline-flex items-center justify-center gap-1.5 rounded-[4px] px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {current.mode === "page" ? (
        <PageField
          value={current.href ?? ""}
          onChange={(href) => onChange({ ...current, href: String(href) })}
        />
      ) : (
        <AssetField
          kind="file"
          value={current.file ?? null}
          onChange={(file) => onChange({ ...current, file: file ?? undefined })}
        />
      )}
    </div>
  );
}

/**
 * Where a button goes.
 *
 * The pages that exist are offered rather than a path to retype, because a
 * mistyped path is a dead button that nothing in the admin would flag. The
 * external escape is still here: not every destination is on this site.
 */
function PageField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: unknown) => void;
}) {
  const pages = useSitePages();
  const match = pages.find((page) => page.path === value);
  /*
   * A stored value that is not one of our pages is an external URL, so the
   * field opens on the right control without being told. Once the admin
   * picks a side that choice wins, which is what keeps an empty URL box
   * from snapping back to the dropdown as they clear it.
   */
  const [choice, setChoice] = useState<"page" | "url" | null>(null);
  const external =
    choice !== null
      ? choice === "url"
      : Boolean(value) && pages.length > 0 && !match;

  return (
    <div className="space-y-1.5">
      {external ? (
        <input
          type="text"
          value={value}
          placeholder="https://example.com"
          onChange={(e) => onChange(e.target.value)}
          className={INPUT}
        />
      ) : (
        <div className="relative">
          <Link2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={`${INPUT} cursor-pointer pl-8`}
          >
            <option value="">Choose a page</option>
            {pages.map((page) => (
              <option key={page._id} value={page.path}>
                {localText(page.title)}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-mono text-[11px] text-slate-500">
          {external ? "External link" : match ? match.path : ""}
        </span>
        <button
          type="button"
          onClick={() => {
            setChoice(external ? "page" : "url");
            onChange("");
          }}
          className="shrink-0 text-[11px] font-semibold text-slate-500 underline underline-offset-2 transition-colors hover:text-slate-800 cursor-pointer"
        >
          {external ? "Pick a page" : "Use a URL"}
        </button>
      </div>
    </div>
  );
}

/**
 * A switch for content that is there or is not.
 *
 * The label sits beside it rather than above, because a switch answers a
 * question and the question has to be next to the answer.
 */
function ToggleField({
  label,
  help,
  value,
  onChange,
}: {
  label: string;
  help?: string;
  value: boolean;
  onChange: (value: unknown) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="min-w-0">
        <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">
          {label}
        </span>
        {help && (
          <span className="mt-0.5 block text-[11px] font-normal leading-snug text-slate-500">
            {help}
          </span>
        )}
      </span>

      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          value ? "bg-sky-500" : "bg-slate-300"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            value ? "translate-x-[18px]" : "translate-x-[2px]"
          }`}
        />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Icon field                                                          */
/* ------------------------------------------------------------------ */

/**
 * Pick from the library or upload an SVG.
 *
 * The amber tile behind the glyph is not a choice the admin makes — it is how
 * the site draws icons, so it is applied automatically. Letting each block
 * carry its own tile colour is exactly how a page stops looking like one
 * brand.
 */
function IconField({
  value,
  onChange,
}: {
  value: IconValue;
  onChange: (value: IconValue) => void;
}) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const [asset] = await uploadFiles([file]);
      if (asset) {
        onChange(toFileRef(asset));
        setOpen(false);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept=".svg,image/svg+xml"
        onChange={(e) => void upload(e.target.files)}
        className="hidden"
      />

      <div className="flex items-center gap-2 rounded-[5px] border border-slate-200 bg-white p-2">
        <IconTile value={value} />

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex h-8 flex-1 items-center justify-center rounded-[5px] border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
        >
          {open ? "Close" : "Change icon"}
        </button>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-busy={busy}
          className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[5px] border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <span>Upload SVG</span>
          )}
        </button>
      </div>

      {open && (
        <div className="mt-1.5 rounded-[5px] border border-slate-200 bg-white p-2">
          {/* Clearing lives here rather than in the row, which has no room. */}
          {value ? (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="mb-2 inline-flex h-7 w-full items-center justify-center gap-1.5 rounded-[5px] text-[11px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-3 w-3" />
              <span>No icon</span>
            </button>
          ) : null}

          <div className="max-h-[228px] overflow-y-auto custom-scrollbar">
            {ICON_GROUPS.map((group) => (
              <div key={group.name} className="mb-2 last:mb-0">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group.name}
                </span>
                <div className="grid grid-cols-7 gap-1">
                  {Object.entries(group.icons).map(([name, Icon]) => {
                    const active = value === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        title={name.replace(/_/g, " ")}
                        aria-label={name.replace(/_/g, " ")}
                        aria-pressed={active}
                        onClick={() => {
                          onChange(name);
                          setOpen(false);
                        }}
                        className={`inline-flex h-8 items-center justify-center rounded-[4px] border transition-colors cursor-pointer ${
                          active
                            ? "border-[#fca311] bg-[#fca311]/15 text-slate-900"
                            : "border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <span role="alert" className="mt-1 block text-[11px] font-semibold text-rose-600">
          {error}
        </span>
      )}
    </div>
  );
}

/** The icon as the site draws it: glyph on the amber tile. */
export function IconTile({
  value,
  size = "md",
}: {
  value: IconValue;
  size?: "sm" | "md";
}) {
  const box = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const glyph = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const Icon = !isUploadedIcon(value) && value ? ICONS[String(value)] : undefined;

  return (
    <span
      className={`inline-flex ${box} shrink-0 items-center justify-center bg-[#fca311] text-slate-900`}
    >
      {isUploadedIcon(value) ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={fileUrl(value.url)} alt="" className={`${glyph} object-contain`} />
      ) : Icon ? (
        <Icon className={glyph} />
      ) : (
        <span className="text-[10px] font-bold text-slate-900/40">—</span>
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Block list (drill in)                                               */
/* ------------------------------------------------------------------ */

/** Hook shared by both lists: HTML5 drag reorder over an index. */
function useRowDrag(onReorder: (from: number, to: number) => void) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const handlers = (index: number) => ({
    onDragStart: () => setDragIndex(index),
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setOverIndex(index);
    },
    onDragEnd: () => {
      setDragIndex(null);
      setOverIndex(null);
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      if (dragIndex !== null) onReorder(dragIndex, index);
      setDragIndex(null);
      setOverIndex(null);
    },
  });

  const classFor = (index: number) =>
    `${overIndex === index && dragIndex !== index ? "border-slate-400" : ""} ${
      dragIndex === index ? "opacity-50" : ""
    }`;

  return { handlers, classFor };
}

/**
 * Blocks of a section: a row each, opening its own panel.
 *
 * The pencil is the affordance for "there is more in here", and the whole row
 * is the target — a 4px icon should not be the only way in.
 */
function RowList({
  field,
  rows,
  onOpen,
  onAdd,
  onRemove,
  onReorder,
}: {
  field: FieldDef;
  rows: SectionItem[];
  onOpen: (index: number) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onReorder: (from: number, to: number) => void;
}) {
  const noun = field.itemNoun ?? "item";
  const atLimit = field.maxItems !== undefined && rows.length >= field.maxItems;
  const hasIcon = field.itemFields?.some((f) => f.kind === "icon");
  const { handlers, classFor } = useRowDrag(onReorder);
  const pages = useSitePages();

  return (
    <div className="space-y-1.5">
      {rows.length === 0 && (
        <p className="rounded-[5px] border border-dashed border-slate-200 px-3 py-4 text-center text-[11px] font-medium text-slate-500">
          No {noun}s yet.
        </p>
      )}

      {rows.map((row, index) => {
        const raw = field.itemTitleField ? row[field.itemTitleField] : undefined;
        /*
         * A service link's own label is optional and usually left empty,
         * because the page already has a name. A list of "Untitled link 1"
         * would be the editor refusing to read what it is holding.
         */
        const pageField = field.itemFields?.find((f) => f.kind === "page");
        const fromPage = pageField
          ? pageTitleFor(pages, String(row[pageField.name] ?? ""))
          : "";
        const title =
          typeof raw === "string" && raw.trim()
            ? raw.trim()
            : fromPage || `Untitled ${noun} ${index + 1}`;

        return (
          <div
            key={index}
            draggable
            {...handlers(index)}
            className={`flex items-center gap-1.5 rounded-[5px] border border-slate-200 bg-white px-2 py-1.5 transition-colors hover:border-slate-300 ${classFor(
              index
            )}`}
          >
            <GripVertical
              className="h-3.5 w-3.5 shrink-0 cursor-grab text-slate-300"
              aria-hidden
            />

            <button
              type="button"
              onClick={() => onOpen(index)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
            >
              {hasIcon && <IconTile value={row.icon as IconValue} size="sm" />}
              <span className="block min-w-0 flex-1 truncate text-xs font-semibold text-slate-800">
                {title}
              </span>
              <Pencil className="h-3 w-3 shrink-0 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onRemove(index)}
              aria-label={`Delete ${noun} ${index + 1}`}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={onAdd}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-[5px] border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>
          {atLimit
            ? `Limit is ${field.maxItems} ${noun}s`
            : (field.addLabel ?? `Add ${noun}`)}
        </span>
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Inline list (checklist items, tags)                                 */
/* ------------------------------------------------------------------ */

/**
 * A list of one-line rows, edited where they sit.
 *
 * Opening a panel to change three words would be absurd, so the pencil turns
 * the row into an input and Enter puts it back. The whole array is handed up
 * at once, which keeps undo working a step at a time.
 */
function NestedList({
  field,
  rows,
  onChange,
}: {
  field: FieldDef;
  rows: SectionItem[];
  onChange: (rows: SectionItem[]) => void;
}) {
  const noun = field.itemNoun ?? "item";
  const textField = field.itemFields?.[0];
  const key = textField?.name ?? "text";
  const atLimit = field.maxItems !== undefined && rows.length >= field.maxItems;
  const [editing, setEditing] = useState<number | null>(null);
  const { handlers, classFor } = useRowDrag((from, to) => {
    const next = [...rows];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
    setEditing((current) => (current === from ? to : current));
  });

  /* Rows with more than a line of text expand in place instead. */
  if (!isInlineList(field)) {
    return <InlineRows field={field} rows={rows} onChange={onChange} />;
  }

  const setText = (index: number, text: string) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, [key]: text } : row)));

  return (
    <div className="space-y-1.5">
      {rows.map((row, index) => {
        const text = typeof row[key] === "string" ? (row[key] as string) : "";
        const isEditing = editing === index;

        return (
          <div
            key={index}
            draggable={!isEditing}
            {...handlers(index)}
            className={`flex items-center gap-1.5 rounded-[5px] border border-slate-200 bg-white px-2 py-1.5 transition-colors ${
              isEditing ? "border-[#fca311]" : "hover:border-slate-300"
            } ${classFor(index)}`}
          >
            <GripVertical
              className={`h-3.5 w-3.5 shrink-0 text-slate-300 ${
                isEditing ? "opacity-40" : "cursor-grab"
              }`}
              aria-hidden
            />
            <Check className="h-3.5 w-3.5 shrink-0 text-[#fca311]" aria-hidden />

            {isEditing ? (
              <input
                type="text"
                autoFocus
                value={text}
                onChange={(e) => setText(index, e.target.value)}
                onBlur={() => setEditing(null)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "Escape") {
                    e.preventDefault();
                    setEditing(null);
                  }
                }}
                aria-label={`${noun} ${index + 1}`}
                className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditing(index)}
                className="min-w-0 flex-1 truncate text-left text-xs font-semibold text-slate-800 cursor-text"
              >
                {text || <span className="text-slate-400">Empty {noun}</span>}
              </button>
            )}

            {!isEditing && (
              <button
                type="button"
                onClick={() => setEditing(index)}
                aria-label={`Edit ${noun} ${index + 1}`}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <Pencil className="h-3 w-3" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
              aria-label={`Delete ${noun} ${index + 1}`}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        );
      })}

      <AddRow
        noun={noun}
        atLimit={atLimit}
        max={field.maxItems}
        onAdd={() => {
          onChange([...rows, blankItem(field.itemFields)]);
          setEditing(rows.length);
        }}
      />

      {rows.length > 1 && (
        <Notice>
          {field.label} show on the site in this order. Drag the handle to
          reorder.
        </Notice>
      )}
    </div>
  );
}

function AddRow({
  noun,
  atLimit,
  max,
  onAdd,
  label,
}: {
  noun: string;
  atLimit: boolean;
  max?: number;
  onAdd: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => !atLimit && onAdd()}
      className="inline-flex w-full items-center justify-center gap-1.5 rounded-[5px] border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 cursor-pointer"
    >
      <Plus className="h-3.5 w-3.5" />
      <span>{atLimit ? `Limit is ${max} ${noun}s` : (label ?? `Add ${noun}`)}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Linked portfolio projects                                           */
/* ------------------------------------------------------------------ */

/**
 * Case study cards backed by Industrial Portfolio.
 *
 * The section stores ids. Everything shown here — thumbnail, name, sector —
 * is read live from the portfolio, so a project renamed there is renamed on
 * the page without anyone revisiting this panel. Removing a row unlinks it;
 * the project itself is untouched, which the wording has to make obvious.
 */
function PortfolioField({
  field,
  ids,
  onChange,
  onPick,
}: {
  field: FieldDef;
  ids: string[];
  onChange: (ids: string[]) => void;
  onPick: () => void;
}) {
  const { projects, loading } = useProjects();
  const linked = projectsByIds(projects, ids);
  const { handlers, classFor } = useRowDrag((from, to) => {
    const next = [...ids];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  });

  return (
    <div className="space-y-1.5">
      {loading && ids.length > 0 && (
        <p className="flex items-center gap-1.5 px-1 text-[11px] font-medium text-slate-500">
          <Loader2 className="h-3 w-3 animate-spin" />
          Loading from Industrial Portfolio…
        </p>
      )}

      {!loading && ids.length === 0 && (
        <p className="rounded-[5px] border border-dashed border-slate-200 px-3 py-4 text-center text-[11px] font-medium text-slate-500">
          No projects linked yet.
        </p>
      )}

      {linked.map((project, index) => (
        <div
          key={project._id}
          draggable
          {...handlers(index)}
          className={`flex items-center gap-2 rounded-[5px] border border-slate-200 bg-white px-2 py-1.5 transition-colors hover:border-slate-300 ${classFor(
            index
          )}`}
        >
          <GripVertical
            className="h-3.5 w-3.5 shrink-0 cursor-grab text-slate-300"
            aria-hidden
          />

          <span className="h-8 w-10 shrink-0 overflow-hidden rounded bg-slate-100">
            {project.thumbnail?.url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fileUrl(project.thumbnail.thumbnailUrl || project.thumbnail.url)}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : null}
          </span>

          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold text-slate-800">
              {localText(project.title) || "Untitled project"}
            </span>
            <span className="block truncate text-[11px] text-slate-500">
              From Industrial Portfolio
            </span>
          </span>

          <a
            href={`/dashboard/industrial-portfolio/${project._id}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${localText(project.title)} in Industrial Portfolio`}
            title="Open in Industrial Portfolio"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <ExternalLink className="h-3 w-3" />
          </a>

          {/* Unlinks only — says so on hover, because a bin here would read
              as "delete the project". */}
          <button
            type="button"
            onClick={() => onChange(ids.filter((id) => id !== project._id))}
            aria-label={`Remove ${localText(project.title)} from this section`}
            title="Remove from this section — the project is not deleted"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={onPick}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-[5px] border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-[#b36f06] transition-colors hover:border-[#fca311] hover:bg-[#fff4e0] cursor-pointer"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span>{field.addLabel ?? "Select projects"}</span>
      </button>

      {/* Amber, not grey: this is not a hint about the control, it is where
          the content actually lives, and the panel cannot show it. */}
      {field.help && <Notice>{field.help}</Notice>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Inline rows                                                         */
/* ------------------------------------------------------------------ */

/**
 * A row that opens where it sits.
 *
 * Used for lists that are shallow — a menu item is a label and a handful of
 * links — where sending the admin to another panel costs more than it saves.
 * It recurses, so a dropdown's links expand inside the menu item that owns
 * them and the nesting stays visible.
 */
function InlineRows({
  field,
  rows,
  onChange,
}: {
  field: FieldDef;
  rows: SectionItem[];
  onChange: (rows: SectionItem[]) => void;
}) {
  const noun = field.itemNoun ?? "item";
  const atLimit = field.maxItems !== undefined && rows.length >= field.maxItems;
  const [open, setOpen] = useState<number | null>(null);
  const pages = useSitePages();
  const { handlers, classFor } = useRowDrag((from, to) => {
    const next = [...rows];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
    setOpen((current) => (current === from ? to : current));
  });

  const write = (index: number, name: string, value: unknown) =>
    onChange(
      rows.map((row, i) => (i === index ? { ...row, [name]: value as never } : row))
    );

  return (
    <div className="space-y-1.5">
      {rows.length === 0 && (
        <p className="rounded-[5px] border border-dashed border-slate-200 px-3 py-4 text-center text-[11px] font-medium text-slate-500">
          No {noun}s yet.
        </p>
      )}

      {rows.map((row, index) => {
        const isOpen = open === index;
        const raw = field.itemTitleField ? row[field.itemTitleField] : undefined;
        /*
         * A service link's own label is optional and usually left empty,
         * because the page already has a name. A list of "Untitled link 1"
         * would be the editor refusing to read what it is holding.
         */
        const pageField = field.itemFields?.find((f) => f.kind === "page");
        const fromPage = pageField
          ? pageTitleFor(pages, String(row[pageField.name] ?? ""))
          : "";
        const title =
          typeof raw === "string" && raw.trim()
            ? raw.trim()
            : fromPage || `Untitled ${noun} ${index + 1}`;

        return (
          <div
            key={index}
            draggable={!isOpen}
            {...handlers(index)}
            className={`overflow-hidden rounded-[5px] border bg-white transition-colors ${
              isOpen ? "border-[#fca311]" : "border-slate-200 hover:border-slate-300"
            } ${classFor(index)}`}
          >
            <div className="flex items-center gap-1.5 px-2 py-1.5">
              <GripVertical
                className={`h-3.5 w-3.5 shrink-0 text-slate-300 ${
                  isOpen ? "opacity-40" : "cursor-grab"
                }`}
                aria-hidden
              />

              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="min-w-0 flex-1 py-0.5 text-left cursor-pointer"
              >
                <span className="block truncate text-xs font-semibold text-slate-800">
                  {title}
                </span>
                {rowSubtitle(field, row, pages) && (
                  <span className="block truncate text-[11px] font-normal text-slate-500">
                    {rowSubtitle(field, row, pages)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onChange(rows.filter((_, i) => i !== index));
                  setOpen(null);
                }}
                aria-label={`Delete ${noun} ${index + 1}`}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>

              <ChevronDown
                aria-hidden
                className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
                  isOpen ? "" : "-rotate-90"
                }`}
              />
            </div>

            {isOpen && (
              <div className="space-y-3 border-t border-slate-200/70 bg-slate-50/50 px-2.5 py-3">
                {field.itemFields
                  ?.filter((sub) => visible(sub, row as Record<string, unknown>))
                  .map((sub) =>
                    sub.kind === "repeater" ? (
                      <div key={sub.name}>
                        <span className={LABEL}>{sub.label}</span>
                        <NestedList
                          field={sub}
                          rows={
                            Array.isArray(row[sub.name])
                              ? (row[sub.name] as SectionItem[])
                              : []
                          }
                          onChange={(next) => write(index, sub.name, next)}
                        />
                      </div>
                    ) : (
                      <Field
                        key={sub.name}
                        field={sub}
                        value={row[sub.name]}
                        onChange={(v) => write(index, sub.name, v)}
                      />
                    )
                  )}
              </div>
            )}
          </div>
        );
      })}

      <AddRow
        noun={noun}
        atLimit={atLimit}
        max={field.maxItems}
        label={field.addLabel}
        onAdd={() => {
          onChange([...rows, blankItem(field.itemFields)]);
          setOpen(rows.length);
        }}
      />
    </div>
  );
}

/**
 * The grey line under a row's name.
 *
 * It answers "what kind of thing is this" without opening it — a dropdown or
 * a link, how many links it holds, which street it is on.
 */
function rowSubtitle(
  field: FieldDef,
  row: SectionItem,
  pages: SitePage[] = []
): string {
  const pageField = field.itemFields?.find((f) => f.kind === "page");
  if (pageField) {
    const href = String(row[pageField.name] ?? "");
    if (!href) return "No page chosen";
    const name = pageTitleFor(pages, href);
    return name ? `Page · ${name}` : href;
  }

  const kindField = field.itemFields?.find((f) => f.kind === "select");
  if (kindField) {
    const value = String(row[kindField.name] ?? kindField.options?.[0]?.value ?? "");
    const href = typeof row.href === "string" ? row.href : "";
    const option = kindField.options?.find((o) => o.value === value);
    if (value === "link") return href ? `Link · ${href}` : "Single link";
    if (option) return option.label;
  }

  const nested = field.itemFields?.find((f) => f.kind === "repeater");
  if (nested) {
    const value = row[nested.name];
    const count = Array.isArray(value) ? value.length : 0;
    const itemNoun = nested.itemNoun ?? "item";
    return `${count} ${itemNoun}${count === 1 ? "" : "s"}`;
  }

  if (typeof row.address === "string" && row.address.trim())
    return row.address.split("\n")[0];
  if (typeof row.href === "string" && row.href.trim()) return row.href;
  /* Otherwise the row's own body text, which is what a stat or a text block
     has to show to be told apart from the one below it. */
  const body = field.itemFields?.find(
    (f) => (f.kind === "text" || f.kind === "textarea") && f.name !== field.itemTitleField
  );
  if (body) {
    const value = row[body.name];
    if (typeof value === "string" && value.trim()) return value.split("\n")[0];
  }
  return "";
}

/**
 * A field the record fills in.
 *
 * Shown rather than hidden, and locked rather than editable: the admin has
 * to be able to see that the heading on this page is the project's title,
 * or they will go looking for the field that sets it. The chip names the
 * record field it comes from, in the words the portfolio screen uses.
 */
function LinkedField({
  field,
  value,
  noRecord,
}: {
  field: FieldDef;
  value?: string;
  /** Nothing is being previewed, so an empty slot is not a missing value. */
  noRecord?: boolean;
}) {
  return (
    <div>
      <span className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className={`${LABEL} mb-0`}>{field.label}</span>
        {field.linkedFrom && (
          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-violet-600">
            <Link2 className="h-2.5 w-2.5" />
            {field.linkedFrom}
          </span>
        )}
      </span>

      <p className="flex items-center gap-2 rounded-[5px] border border-dashed border-violet-200 bg-violet-50/50 px-3 py-2">
        <Lock className="h-3 w-3 shrink-0 text-violet-400" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-[13px] text-slate-700">
          {value?.trim() ? (
            value
          ) : (
            <span className="text-slate-400">
              {noRecord ? "Shown once you preview a record" : "Not set on the previewed record"}
            </span>
          )}
        </span>
      </p>
    </div>
  );
}

/**
 * A set of on/off choices, as pills.
 *
 * Switches would be truer to what each one does, but seven stacked switches
 * is a screenful for one decision; the row of pills is also a readable
 * picture of the search bar it builds.
 */
function ChipsField({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <div>
      <span className={LABEL}>{field.label}</span>
      {field.help && (
        <span className="-mt-1 mb-1.5 block text-[11px] leading-snug text-slate-500">
          {field.help}
        </span>
      )}

      <div className="flex flex-wrap gap-1.5">
        {field.options?.map((option) => {
          const on = value.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              role="switch"
              aria-checked={on}
              onClick={() =>
                onChange(
                  on
                    ? value.filter((v) => v !== option.value)
                    : [...value, option.value]
                )
              }
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                on
                  ? "border-sky-300 bg-sky-50 text-sky-800"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700"
              }`}
            >
              {on && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
