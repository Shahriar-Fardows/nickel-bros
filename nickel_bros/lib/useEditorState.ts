"use client";

import { useCallback, useMemo, useState } from "react";
import {
  PageSectionData,
  SectionItem,
  blankItem,
  derivedData,
  repeaterField,
  sampleSection,
  sectionDef,
} from "./sections";

/**
 * Editor state for one page.
 *
 * Every mutation goes through `commit`, which pushes the previous sections
 * onto a history stack — that is what makes undo/redo cover each change
 * rather than only the last one. `dirty` is derived from the saved baseline,
 * so saving clears it without a separate flag to forget to reset.
 */

interface History {
  past: PageSectionData[][];
  present: PageSectionData[];
  future: PageSectionData[][];
}

const LIMIT = 50;

export function useEditorState(initial: PageSectionData[]) {
  const [history, setHistory] = useState<History>({
    past: [],
    present: initial,
    future: [],
  });
  /** What the server currently holds; `dirty` compares against this. */
  const [baseline, setBaseline] = useState<PageSectionData[]>(initial);
  const [selectedKey, setSelectedKey] = useState<string | null>(
    initial.find((s) => !s.hidden)?.key ?? initial[0]?.key ?? null
  );
  /**
   * Which repeater row of the selected section is open. Exactly one at a
   * time, which is what lets the preview point at a single card.
   */
  const [openItem, setOpenItem] = useState<number | null>(null);

  const sections = history.present;

  const commit = useCallback((next: PageSectionData[]) => {
    setHistory((h) => ({
      past: [...h.past, h.present].slice(-LIMIT),
      present: next.map((section, index) => ({ ...section, order: index })),
      // A new edit makes the redo branch unreachable.
      future: [],
    }));
  }, []);

  /** Replace the whole set without touching history — used when loading. */
  const reset = useCallback((next: PageSectionData[]) => {
    setHistory({ past: [], present: next, future: [] });
    setBaseline(next);
    setSelectedKey(next.find((s) => !s.hidden)?.key ?? next[0]?.key ?? null);
    setOpenItem(null);
  }, []);

  /** Called after a successful save: the server now matches what is on screen. */
  const markSaved = useCallback(() => {
    setBaseline(history.present);
  }, [history.present]);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.past.length) return h;
      const previous = h.past[h.past.length - 1];
      return {
        past: h.past.slice(0, -1),
        present: previous,
        future: [h.present, ...h.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((h) => {
      if (!h.future.length) return h;
      const [next, ...rest] = h.future;
      return { past: [...h.past, h.present], present: next, future: rest };
    });
  }, []);

  /* ---------------------------------------------------------------- */
  /* Section operations                                                 */
  /* ---------------------------------------------------------------- */

  /*
   * Any edit clears `sample`: a section the admin has typed into is theirs
   * now, whatever it started as, and that is what the "n of m edited"
   * count on a template page is counting.
   */
  const updateField = useCallback(
    (key: string, field: string, value: unknown) => {
      commit(
        sections.map((section) =>
          section.key === key
            ? {
                ...section,
                sample: false,
                data: {
                  ...section.data,
                  [field]: value,
                  /* Some choices carry their own consequences; the schema
                     says which, so the state hook stays general. */
                  ...derivedData(section.type, section.data, field, value),
                },
              }
            : section
        )
      );
    },
    [commit, sections]
  );

  const move = useCallback(
    (key: string, direction: -1 | 1) => {
      const from = sections.findIndex((s) => s.key === key);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= sections.length) return;
      const next = [...sections];
      [next[from], next[to]] = [next[to], next[from]];
      commit(next);
    },
    [commit, sections]
  );

  /** Drag-and-drop reorder: pull one section out and drop it at `toIndex`. */
  const reorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      const next = [...sections];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      commit(next);
    },
    [commit, sections]
  );

  const toggleHidden = useCallback(
    (key: string) => {
      commit(
        sections.map((section) =>
          section.key === key
            ? { ...section, hidden: !section.hidden }
            : section
        )
      );
    },
    [commit, sections]
  );

  const duplicate = useCallback(
    (key: string) => {
      const index = sections.findIndex((s) => s.key === key);
      if (index < 0) return;
      const source = sections[index];
      const copy: PageSectionData = {
        ...source,
        key: `${source.type}-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 7)}`,
        // A deep copy, or editing the duplicate would edit the original's
        // repeater rows too.
        data: structuredClone(source.data),
      };
      const next = [...sections];
      next.splice(index + 1, 0, copy);
      commit(next);
      setSelectedKey(copy.key);
    },
    [commit, sections]
  );

  const remove = useCallback(
    (key: string) => {
      const index = sections.findIndex((s) => s.key === key);
      const next = sections.filter((s) => s.key !== key);
      commit(next);
      if (selectedKey === key) {
        // Land on the neighbour rather than dropping the panel to nothing.
        setSelectedKey(next[Math.min(index, next.length - 1)]?.key ?? null);
        setOpenItem(null);
      }
    },
    [commit, sections, selectedKey]
  );

  /**
   * Insert below the selected section rather than at the end: the admin is
   * looking at a section when they reach for "+ Add section", and landing the
   * new one out of sight at the bottom of the page is never what they meant.
   */
  const add = useCallback(
    (type: string, afterKey?: string | null) => {
      const anchor = afterKey === undefined ? selectedKey : afterKey;
      const at = anchor ? sections.findIndex((s) => s.key === anchor) : -1;
      const index = at < 0 ? sections.length : at + 1;
      const section = sampleSection(type, index);
      const next = [...sections];
      next.splice(index, 0, section);
      commit(next);
      setSelectedKey(section.key);
      setOpenItem(null);
    },
    [commit, sections, selectedKey]
  );

  /* ---------------------------------------------------------------- */
  /* Repeater rows (cards, columns, logos, tags)                        */
  /* ---------------------------------------------------------------- */

  /** Read the rows of a section's repeater, whatever the field is called. */
  const itemsOf = useCallback(
    (key: string): { field: string; rows: SectionItem[] } | null => {
      const section = sections.find((s) => s.key === key);
      if (!section) return null;
      const field = repeaterField(sectionDef(section.type), section.data);
      if (!field) return null;
      const raw = section.data[field.name];
      return { field: field.name, rows: Array.isArray(raw) ? raw : [] };
    },
    [sections]
  );

  const writeItems = useCallback(
    (key: string, field: string, rows: SectionItem[]) => {
      commit(
        sections.map((section) =>
          section.key === key
            ? {
                ...section,
                sample: false,
                data: { ...section.data, [field]: rows },
              }
            : section
        )
      );
    },
    [commit, sections]
  );

  const addItem = useCallback(
    (key: string) => {
      const found = itemsOf(key);
      if (!found) return;
      const target = sections.find((s) => s.key === key)!;
      const def = repeaterField(sectionDef(target.type), target.data);
      if (def?.maxItems && found.rows.length >= def.maxItems) return;
      const rows = [...found.rows, blankItem(def?.itemFields)];
      writeItems(key, found.field, rows);
      // Open the one just added — it is what the admin is about to fill in.
      setOpenItem(rows.length - 1);
      setSelectedKey(key);
    },
    [itemsOf, sections, writeItems]
  );

  const updateItem = useCallback(
    (key: string, index: number, field: string, value: unknown) => {
      const found = itemsOf(key);
      if (!found) return;
      writeItems(
        key,
        found.field,
        found.rows.map((row, i) =>
          i === index ? { ...row, [field]: value as never } : row
        )
      );
    },
    [itemsOf, writeItems]
  );

  const removeItem = useCallback(
    (key: string, index: number) => {
      const found = itemsOf(key);
      if (!found) return;
      writeItems(
        key,
        found.field,
        found.rows.filter((_, i) => i !== index)
      );
      // Collapse rather than silently opening whatever slid into this slot.
      setOpenItem((current) => (current === index ? null : current));
    },
    [itemsOf, writeItems]
  );

  const reorderItems = useCallback(
    (key: string, from: number, to: number) => {
      if (from === to) return;
      const found = itemsOf(key);
      if (!found) return;
      const rows = [...found.rows];
      const [moved] = rows.splice(from, 1);
      rows.splice(to, 0, moved);
      writeItems(key, found.field, rows);
      setOpenItem((current) => (current === from ? to : current));
    },
    [itemsOf, writeItems]
  );

  const dirty = useMemo(
    () => JSON.stringify(sections) !== JSON.stringify(baseline),
    [sections, baseline]
  );

  const selected = useMemo(
    () => sections.find((s) => s.key === selectedKey) ?? null,
    [sections, selectedKey]
  );

  /** Selecting a different section closes whatever card was open in it. */
  const select = useCallback(
    (key: string | null) => {
      if (key !== selectedKey) setOpenItem(null);
      setSelectedKey(key);
    },
    [selectedKey]
  );

  return {
    sections,
    selected,
    selectedKey,
    setSelectedKey: select,
    openItem,
    setOpenItem,
    itemsOf,
    addItem,
    updateItem,
    removeItem,
    reorderItems,
    dirty,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo,
    redo,
    reset,
    markSaved,
    updateField,
    move,
    reorder,
    toggleHidden,
    duplicate,
    remove,
    add,
  };
}
