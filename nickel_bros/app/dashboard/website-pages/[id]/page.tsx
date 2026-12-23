"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  FileText,
  Search,
  LayoutList,
  Eye,
  EyeOff,
  Copy,
  Loader2,
  Globe,
  Layout,
  Monitor,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Redo2,
  Smartphone,
  Trash2,
  Undo2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Layers,
  Link2,
  Sparkles,
  X,
} from "lucide-react";
import { announceChange, api, ApiError } from "@/lib/api";
import { useEditorState } from "@/lib/useEditorState";
import {
  PageSectionData,
  fieldGroups,
  repeaterField,
  sectionDef,
} from "@/lib/sections";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import SectionTree from "@/components/editor/SectionTree";
import SettingsPanel from "@/components/editor/SettingsPanel";
import AddSectionDialog from "@/components/editor/AddSectionDialog";
import PublishDialog, { PublishWhen } from "@/components/editor/PublishDialog";
import StartBuilding from "@/components/editor/StartBuilding";
import ProjectPicker from "@/components/editor/ProjectPicker";
import SectionRenderer from "@/components/site/SectionRenderer";
import SiteMotion from "@/components/site/SiteMotion";
import { EditorScope } from "@/components/site/SiteContext";
import { useStoredFlag } from "@/lib/useStoredFlag";
import { FileRef, SitePage, text as localText } from "@/lib/types";
import { primeSitePages } from "@/lib/sitePages";
import { siteUrl } from "@/lib/hosts";
import { pageTemplate, sectionName } from "@/lib/pageTemplates";
import {
  ITEM_SOURCE,
  ItemRecord,
  itemKindFor,
  linkedValues,
  useItemRecords,
} from "@/lib/itemPreview";
import {
  PagePatch,
  SettingsFields,
  SettingsNav,
  SettingsPreview,
  SettingsView,
} from "@/components/editor/PageSettings";
import {
  GLOBALS,
  HEADER_VARIANTS,
  defaultGlobal,
} from "@/lib/globals";

/**
 * The page editor: structure on the left, the real page in the middle,
 * the selected section's settings on the right.
 *
 * It renders outside the dashboard shell — an editor wants the whole window,
 * and the sidebar would compete with the section tree.
 */
export default function PageEditor() {
  const params = useParams();
  const router = useRouter();
  const pageId = (params?.id as string) || "";

  const [page, setPage] = useState<SitePage | null>(null);
  const [pages, setPages] = useState<SitePage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  /*
   * The preview runs the site's motion, because a preview that cannot
   * show the motion is not showing the page. It is a switch rather than
   * a fact: a reveal that waits for a scroll keeps content out of sight
   * while you are trying to edit it, so anyone doing a long copy pass
   * turns it off — and the choice is remembered.
   */
  const [motion, setMotion] = useStoredFlag("nb:preview-motion", true);
  const toggleMotion = () => setMotion(!motion);

  /* The element the preview scrolls inside: ScrollTrigger watches that
     rather than the window. State, not a ref, so the motion mounts once
     it exists. */
  const [previewEl, setPreviewEl] = useState<HTMLElement | null>(null);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [panel, setPanel] = useState<"sections" | "preview" | "settings">(
    "preview"
  );

  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  /** The success modal's words, which differ for a draft and a publish. */
  const [saved, setSaved] = useState<{ title: string; message: string } | null>(
    null
  );
  /** Where the leave warning goes once it is confirmed. */
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [switcherQuery, setSwitcherQuery] = useState("");
  const [confirmExit, setConfirmExit] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<string | null>(null);
  /** The pre-publish check, shown the first time a page goes live. */
  const [confirmPublish, setConfirmPublish] = useState(false);
  /** The "made from a template" banner, until the admin closes it. */
  const [showTemplateNote, setShowTemplateNote] = useState(true);
  /** Which record an item template is being previewed with. */
  const [previewId, setPreviewId] = useState<string | null>(null);

  const switcherRef = useRef<HTMLDivElement>(null);
  const editor = useEditorState([]);
  /** The section library. Opened from the tree or the + between sections. */
  const [library, setLibrary] = useState<{ after: string | null } | null>(null);
  /** The section whose portfolio picker is open, if any. */
  const [pickFor, setPickFor] = useState<string | null>(null);

  /** Sections, or everything about the page that is not its sections. */
  const [tab, setTab] = useState<"sections" | "settings">("sections");
  const [settingsView, setSettingsView] = useState<SettingsView>("general");
  /** Draft of the page record itself; saved alongside the sections. */
  const [draft, setDraft] = useState<PagePatch>({});
  /** A field group the tree asked the panel to jump to. */
  const [jumpGroup, setJumpGroup] = useState<string | null>(null);
  /** A page action waiting on confirmation. */
  const [pageAction, setPageAction] = useState<
    "duplicate" | "unpublish" | "delete" | null
  >(null);

  /*
   * The header and footer are edited where they are seen: on a page, from
   * the same tree. Each one is a record of its own, loaded alongside.
   */
  const [globals, setGlobals] = useState<Record<string, SitePage | null>>({});
  const [globalDraft, setGlobalDraft] = useState<Record<string, PageSectionData>>({});
  const [globalBase, setGlobalBase] = useState<Record<string, string>>({});
  const [selectedGlobal, setSelectedGlobal] = useState<string | null>(null);
  /** Which of the two headers the header editor is pointed at. */
  const [headerVariant, setHeaderVariant] = useState("header-industrial");
  /** Which globals have been changed and still need writing. */
  const dirtyGlobals = Object.keys(globalDraft).filter(
    (id) => JSON.stringify(globalDraft[id]) !== globalBase[id]
  );

  /** Unsaved covers the sections, the page's settings and the globals. */
  const dirty =
    editor.dirty || Object.keys(draft).length > 0 || dirtyGlobals.length > 0;

  const { reset } = editor;

  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!pageId) return;
    let cancelled = false;

    Promise.all([
      api.get<SitePage>(`/pages/${pageId}`),
      api
        .list<SitePage>("/pages", { limit: 100, sort: "order" })
        .catch(() => ({ data: [] })),
      /* Globals are looked up by path: they may not exist yet. */
      api
        .list<SitePage>("/pages", { pageType: "global", limit: 20 })
        .catch(() => ({ data: [] })),
    ])
      .then(([doc, list, globalList]) => {
        if (cancelled) return;
        setPage(doc);
        setPages(list.data ?? []);
        /* The link pickers read the same list rather than fetch it again. */
        primeSitePages(list.data ?? []);
        setDraft({});
        reset(normalise(doc));

        const found: Record<string, SitePage | null> = {};
        const sections: Record<string, PageSectionData> = {};
        const base: Record<string, string> = {};
        GLOBALS.forEach((g) => {
          const record =
            (globalList.data ?? []).find((x) => x.path === g.path) ?? null;
          found[g.id] = record;
          const section =
            record?.sections?.length
              ? (normalise(record)[0] ?? defaultGlobal(g))
              : defaultGlobal(g);
          sections[g.id] = section;
          base[g.id] = JSON.stringify(section);
        });
        setGlobals(found);
        setGlobalDraft(sections);
        setGlobalBase(base);
        setHeaderVariant(
          doc.surface === "residential"
            ? "header-residential"
            : "header-industrial"
        );
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiError ? err.message : "Could not load the page."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pageId, reset]);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (
        switcherRef.current &&
        !switcherRef.current.contains(event.target as Node)
      ) {
        setShowSwitcher(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Undo/redo from the keyboard, the way every other editor works.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod || event.key.toLowerCase() !== "z") return;
      const target = event.target as HTMLElement | null;
      // Let a focused field keep its own undo stack.
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA"].includes(target.tagName))
      ) {
        return;
      }
      event.preventDefault();
      if (event.shiftKey) editor.redo();
      else editor.undo();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [editor]);

  // The browser's own guard, for a tab close rather than an in-app exit.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  /* ---------------------------------------------------------------- */

  /**
   * Save, as a draft or live.
   *
   * `when` only arrives from the pre-publish check. A scheduled publish is
   * still a draft save — the page is not live, it just carries the date it
   * should become live — so the two cannot both be true.
   */
  const save = async (mode: "draft" | "publish", when?: PublishWhen) => {
    if (saving) return;
    const scheduled = mode === "publish" && Boolean(when?.at);
    /* Whether this is the page's first time live, which is the only time
       the admin is sent back to the list to see it land. */
    const firstTime = mode === "publish" && !scheduled && !page?.publishedAt;
    setSaving(mode);
    setSaveError(null);
    try {
      const body = {
        sections: editor.sections,
        // The page record's own fields, edited under "Page settings".
        ...draft,
        // Save draft keeps the page off the live site; publish pushes it.
        ...(mode === "publish"
          ? scheduled
            ? {
                status: "draft",
                schedule: { mode: "schedule", at: when!.at },
              }
            : {
                status: "published",
                publishedAt: new Date().toISOString(),
                // Going live now leaves nothing to schedule.
                schedule: { mode: "manual" },
              }
          : { status: "draft" }),
      };

      const saved = await api.patch<SitePage>(`/pages/${pageId}`, body);

      /* Globals are separate records; only the touched ones are written. */
      const writtenGlobals: Record<string, SitePage | null> = { ...globals };
      for (const id of dirtyGlobals) {
        const g = GLOBALS.find((x) => x.id === id)!;
        const body = {
          sections: [globalDraft[id]],
          ...(mode === "publish"
            ? { status: "published", publishedAt: new Date().toISOString() }
            : {}),
        };
        writtenGlobals[id] = globals[id]?._id
          ? await api.patch<SitePage>(`/pages/${globals[id]!._id}`, body)
          : await api.post<SitePage>("/pages", {
              ...body,
              title: { en: g.label },
              slug: g.id,
              path: g.path,
              pageType: "global",
              surface:
                g.id === "header-residential" ? "residential" : "main",
              usageNote: { en: g.banner },
            });
      }
      setGlobals(writtenGlobals);
      setGlobalBase(
        Object.fromEntries(
          Object.entries(globalDraft).map(([id, sec]) => [
            id,
            JSON.stringify(sec),
          ])
        )
      );

      setPage(saved);
      setDraft({});
      editor.markSaved();
      setConfirmPublish(false);

      /*
       * The site keeps what it reads, so it has to be told. A changed
       * header or footer frames every address, which is why those are
       * named rather than the page: the handler reads that as "clear
       * the lot", because it is.
       */
      await announceChange([
        saved.path,
        ...dirtyGlobals.map((id) => `/_globals/${id}`),
      ]);

      /* The first time a page goes live, the news is not "saved" but "it is
         on the website now" — so the admin is put back on the list, where
         the new row and its live link are. */
      if (firstTime) {
        router.push(
          `/dashboard/website-pages?published=${saved._id}`
        );
        return;
      }

      setSaved(
        scheduled
          ? {
              title: "Scheduled",
              message: `${localText(saved.title)} will go live on ${new Date(
                when!.at!
              ).toLocaleString()}. It stays a draft until then.`,
            }
          : mode === "publish"
          ? {
              title: "Changes published!",
              message:
                dirtyGlobals.length > 0
                  ? `Your changes to ${localText(saved.title)} are live, and the shared header and footer are updated on every page.`
                  : `Your changes to ${localText(saved.title)} are now live on the website.`,
            }
          : {
              title: "Draft saved",
              message:
                "Your changes are kept. The live page is unchanged until you publish.",
            }
      );
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the page."
      );
    } finally {
      setSaving(null);
    }
  };

  /** The page as it would be after saving, which is what previews show. */
  const draftPage: SitePage | null = page
    ? ({ ...page, ...draft, sections: editor.sections } as SitePage)
    : null;

  /** Pre-fills the search snippet, so the admin starts from real words. */
  const heroText = (() => {
    const hero = editor.sections.find((s) => s.type === "hero");
    const body = typeof hero?.data?.body === "string" ? hero.data.body : "";
    return body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
  })();

  const heroImage = (() => {
    const hero = editor.sections.find((s) => s.type === "hero");
    const image = hero?.data?.backgroundImage;
    return image && typeof image === "object" ? (image as FileRef) : null;
  })();

  /*
   * An item template is one page design used by every record, so it is only
   * honest to look at next to a real one. The first record stands in until
   * the admin picks another — an empty template says nothing about the
   * title that wraps or the project with no photos.
   */
  const itemKind = page?.pageType === "item_template" ? itemKindFor(page) : null;
  const records = useItemRecords(itemKind);
  const previewRecord: ItemRecord | null =
    records.find((r) => r._id === previewId) ?? records[0] ?? null;
  const itemSource = itemKind ? ITEM_SOURCE[itemKind] : null;

  /*
   * Where a collection page gets its rows. Both collections Nickel Bros
   * lists are managed on their own dashboard screen, so this says which,
   * and offers the door rather than describing where to find it.
   */
  const collectionSource = (() => {
    if (page?.pageType !== "collection") return null;
    return page.surface === "residential"
      ? ITEM_SOURCE.house
      : ITEM_SOURCE.project;
  })();

  const kindNote =
    collectionSource
      ? {
          tone: "sky" as const,
          Icon: Layers,
          title: "Collection page",
          body: `Lists every ${collectionSource.noun} from ${collectionSource.label}. New ones appear here automatically.`,
          sourceLabel: collectionSource.label,
          href: collectionSource.href,
        }
      : itemSource
        ? {
            tone: "violet" as const,
            Icon: Link2,
            title: "Item template",
            body: `One page design, used by every ${itemSource.noun}. Fields marked with a link come from the ${itemSource.noun} itself.`,
            sourceLabel: itemSource.label,
            href: itemSource.href,
          }
        : null;

  /** The header this page shows, which the preview and the tree both use. */
  const pageHeaderId =
    page?.surface === "residential" ? "header-residential" : "header-industrial";

  /** The global currently open in the right panel, if any. */
  const openGlobal = selectedGlobal
    ? GLOBALS.find((g) => g.id === selectedGlobal)
    : undefined;
  const openGlobalDef = openGlobal ? sectionDef(openGlobal.sectionType) : undefined;
  const openGlobalSection = selectedGlobal ? globalDraft[selectedGlobal] : undefined;

  /** Edit a field on the open global. */
  const setGlobalField = (field: string, value: unknown) => {
    if (!selectedGlobal) return;
    setGlobalDraft((current) => ({
      ...current,
      [selectedGlobal]: {
        ...current[selectedGlobal],
        data: { ...current[selectedGlobal].data, [field]: value },
      },
    }));
  };

  /**
   * Duplicate, unpublish and delete.
   *
   * All three are confirmed first: a duplicate is cheap to undo but the other
   * two change what the public sees, and delete cannot be undone at all.
   */
  const runPageAction = async () => {
    if (!pageAction || !page) return;
    setSaveError(null);
    try {
      if (pageAction === "duplicate") {
        const copy = await api.post<SitePage>("/pages", {
          title: { en: `${localText(page.title)} (copy)` },
          slug: `${page.slug}-copy-${uniqueSuffix()}`,
          path: `${page.path}-copy`,
          handle: `${page.handle || page.slug}-copy`,
          parent:
            typeof page.parent === "string" ? page.parent : page.parent?._id,
          pageType: page.pageType,
          surface: page.surface,
          template: page.template,
          sections: editor.sections,
          status: "draft",
        });
        setPageAction(null);
        router.push(`/dashboard/website-pages/${copy._id}`);
        return;
      }

      if (pageAction === "unpublish") {
        const next = await api.patch<SitePage>(`/pages/${page._id}`, {
          status: "draft",
        });
        setPage(next);
        setPageAction(null);
        setSaved({
          title: "Page unpublished",
          message:
            "This page is off the live site. Its content is kept, and you can publish it again.",
        });
        return;
      }

      await api.delete(`/pages/${page._id}`);
      setPageAction(null);
      leave();
    } catch (err) {
      setPageAction(null);
      setSaveError(
        err instanceof ApiError ? err.message : "Could not complete that."
      );
    }
  };

  const leave = useCallback(() => {
    router.push("/dashboard/website-pages");
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6f8]">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        <span className="sr-only">Loading the page</span>
      </div>
    );
  }

  if (!page) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#f4f6f8]">
        <p className="text-sm font-semibold text-rose-600">
          {loadError ?? "That page could not be found."}
        </p>
        <button
          onClick={leave}
          className="text-sm font-semibold text-slate-900 underline underline-offset-4 cursor-pointer"
        >
          Back to All Pages
        </button>
      </div>
    );
  }

  const def = editor.selected ? sectionDef(editor.selected.type) : undefined;

  /** The section and field the portfolio picker is editing, if it is open. */
  const pickTarget = (() => {
    const target = editor.sections.find((s) => s.key === pickFor);
    if (!target) return null;
    const field = repeaterField(sectionDef(target.type), target.data);
    return field?.kind === "portfolio" ? { section: target, field } : null;
  })();
  const visibleSections = editor.sections.filter((s) => !s.hidden);

  /*
   * How much of a template page is still template.
   *
   * Counted from the sections themselves rather than remembered, so it is
   * right after an undo, after a section is deleted, and after the admin
   * comes back to a half-finished page tomorrow.
   */
  const sampleCount = editor.sections.filter((s) => s.sample).length;
  const template = pageTemplate(page.template ?? "");
  const templateNote =
    showTemplateNote && sampleCount > 0 && editor.sections.length > 0
      ? {
          label: template?.label,
          edited: editor.sections.length - sampleCount,
          total: editor.sections.length,
        }
      : null;

  /** The switcher's list: every page, narrowed by what has been typed. */
  const switcherNeedle = switcherQuery.trim().toLowerCase();
  const switcherPages = pages.filter((other) => {
    if (!switcherNeedle) return true;
    return (
      localText(other.title).toLowerCase().includes(switcherNeedle) ||
      (other.path ?? "").toLowerCase().includes(switcherNeedle)
    );
  });

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f4f6f8]">
      {/* ---------------------------------------------------------- */}
      {/* Top bar                                                      */}
      {/* ---------------------------------------------------------- */}
      <header className="flex shrink-0 items-center gap-3 border-b border-slate-800/60 bg-[#141b2d] px-3 py-2">
        <button
          type="button"
          onClick={() => (dirty ? setConfirmExit(true) : leave())}
          className="inline-flex h-8 items-center gap-1.5 rounded-[5px] px-2 text-xs font-semibold text-gray-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Exit</span>
        </button>

        <Image
          src="/login_Page_assisest/logo.png"
          alt="Nickel Bros"
          width={220}
          height={65}
          className="h-5 w-auto shrink-0 object-contain"
        />

        <span className="hidden text-xs font-normal text-gray-400 sm:inline">
          {page.surface === "main"
            ? "Main site"
            : page.surface === "industrial"
              ? "Industrial Web Pages"
              : "Residential Web Pages"}{" "}
          /
        </span>

        {/* Page switcher — move between pages without leaving the editor. */}
        <div className="relative" ref={switcherRef}>
          <button
            type="button"
            onClick={() => setShowSwitcher((open) => !open)}
            aria-expanded={showSwitcher}
            className="inline-flex h-8 items-center gap-2 rounded-[5px] bg-white/10 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 cursor-pointer"
          >
            <span className="max-w-[160px] truncate">
              {localText(page.title)}
            </span>
            <StatusDot status={page.status} />
            <ChevronDown className="h-3.5 w-3.5 text-gray-300" />
          </button>

          {showSwitcher && (
            /*
             * The page list, where an admin already is.
             *
             * Moving between pages is the most common thing to do after
             * finishing one, and routing back through All Pages to do it
             * costs two screens and loses the editor's place.
             */
            <div className="absolute left-0 z-50 mt-1 w-72 overflow-hidden rounded-md border border-slate-200 bg-white shadow-xl">
              <div className="border-b border-slate-100 p-2">
                <span className="relative block">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={switcherQuery}
                    onChange={(e) => setSwitcherQuery(e.target.value)}
                    placeholder="Find a page"
                    autoFocus
                    className="w-full rounded-[5px] border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                  />
                </span>
              </div>

              <div className="max-h-72 overflow-y-auto p-1 custom-scrollbar">
                <SwitcherLabel>Pages</SwitcherLabel>

                {switcherPages.length === 0 && (
                  <p className="px-2 py-3 text-center text-[11px] font-medium text-slate-500">
                    No page matches “{switcherQuery}”.
                  </p>
                )}

                {switcherPages.map((other) => {
                  const current = other._id === pageId;
                  return (
                    <button
                      key={other._id}
                      type="button"
                      onClick={() => {
                        setShowSwitcher(false);
                        if (current) return;
                        if (dirty) {
                          setLeaveTo(other._id);
                          setConfirmExit(true);
                          return;
                        }
                        router.push(`/dashboard/website-pages/${other._id}`);
                      }}
                      className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left transition hover:bg-slate-50 cursor-pointer ${
                        current ? "bg-slate-50" : ""
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-slate-800">
                          {localText(other.title)}
                        </span>
                        <span className="block truncate font-mono text-[11px] text-slate-500">
                          {other.path}
                        </span>
                      </span>
                      <StatusDot status={other.status} dark />
                      {current && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                          aria-label="Current page"
                        />
                      )}
                    </button>
                  );
                })}

                {/* The header and footer are not pages, but this is where an
                    admin looks for them once they are thinking in pages. */}
                <SwitcherLabel>Shared</SwitcherLabel>
                {[
                  { id: pageHeaderId, label: "Header" },
                  { id: "footer", label: "Footer" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setShowSwitcher(false);
                      setSelectedGlobal(item.id);
                      if (item.id !== "footer") setHeaderVariant(item.id);
                      editor.setSelectedKey(null);
                      setTab("sections");
                      setPanel("settings");
                    }}
                    className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left transition hover:bg-slate-50 cursor-pointer"
                  >
                    <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="flex-1 truncate text-xs font-semibold text-slate-800">
                      {item.label}
                    </span>
                    <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      Global
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowSwitcher(false);
                  if (dirty) {
                    setLeaveTo(null);
                    setConfirmExit(true);
                    return;
                  }
                  leave();
                }}
                className="flex w-full items-center gap-2 border-t border-slate-100 px-3 py-2 text-left text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              >
                <LayoutList className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                View all pages
              </button>
            </div>
          )}
        </div>

        {/*
          An item template draws itself from a record, so the editor has to
          say which one — and let the admin swap it, because the layout
          that survives a short title is not the one that survives a long
          one. It changes nothing on the page; it only changes the example.
        */}
        {itemKind && records.length > 0 && (
          <label className="hidden items-center gap-2 xl:flex">
            <span className="shrink-0 text-xs font-normal text-gray-400">
              Preview with
            </span>
            <select
              value={previewRecord?._id ?? ""}
              onChange={(e) => setPreviewId(e.target.value)}
              aria-label={`Preview this template with a ${ITEM_SOURCE[itemKind].noun}`}
              className="h-8 max-w-[200px] cursor-pointer rounded-[5px] border border-white/15 bg-white/10 px-2 text-xs font-semibold text-white focus:outline-none [&>option]:text-slate-900"
            >
              {records.map((record) => (
                <option key={record._id} value={record._id}>
                  {record.title}
                </option>
              ))}
            </select>
          </label>
        )}

        <button
          type="button"
          onClick={toggleMotion}
          aria-pressed={motion}
          title={
            motion
              ? "Motion is on — the preview animates the way the site does"
              : "Motion is off — every section is drawn where it lands"
          }
          className={`ml-auto hidden h-8 items-center gap-1.5 rounded-[5px] border px-2.5 text-xs font-semibold transition-colors cursor-pointer lg:inline-flex ${
            motion
              ? "border-[#fca311]/40 bg-[#fca311]/15 text-[#fca311]"
              : "border-white/15 text-gray-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          {motion ? (
            <Play className="h-3.5 w-3.5" />
          ) : (
            <Pause className="h-3.5 w-3.5" />
          )}
          <span>Motion</span>
        </button>

        {/* Device toggle */}
        <div className="hidden items-center gap-0.5 rounded-[5px] bg-white/10 p-0.5 lg:flex">
          {(
            [
              { key: "desktop", Icon: Monitor, label: "Desktop preview" },
              { key: "mobile", Icon: Smartphone, label: "Mobile preview" },
            ] as const
          ).map(({ key, Icon, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setDevice(key)}
              aria-label={label}
              aria-pressed={device === key}
              title={
                key === "mobile"
                  ? "Mobile preview — the mobile site designs are still to come"
                  : label
              }
              className={`inline-flex h-7 w-8 items-center justify-center rounded-[4px] transition-colors cursor-pointer ${
                device === key
                  ? "bg-white text-slate-900"
                  : "text-gray-300 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>

        {dirty && (
          <span className="hidden items-center gap-1.5 text-xs font-semibold text-[#fca311] sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#fca311]" />
            Unsaved changes
          </span>
        )}

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={editor.undo}
            aria-label="Undo"
            title={editor.canUndo ? "Undo" : "Nothing to undo"}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[5px] transition-colors cursor-pointer ${
              editor.canUndo
                ? "text-gray-200 hover:bg-white/10 hover:text-white"
                : "text-gray-600"
            }`}
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={editor.redo}
            aria-label="Redo"
            title={editor.canRedo ? "Redo" : "Nothing to redo"}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[5px] transition-colors cursor-pointer ${
              editor.canRedo
                ? "text-gray-200 hover:bg-white/10 hover:text-white"
                : "text-gray-600"
            }`}
          >
            <Redo2 className="h-4 w-4" />
          </button>
        </div>

        {/* Absolute, because the editor answers on its own host and the
            page it is previewing is not served there. */}
        <a
          href={siteUrl(page.path ?? "/")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-[5px] border border-white/15 px-2.5 text-xs font-semibold text-gray-200 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Eye className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Preview</span>
        </a>

        {/* Width is locked so the spinner cannot shift the bar. */}
        <button
          type="button"
          onClick={() => void save("draft")}
          aria-busy={saving === "draft"}
          className="inline-flex h-8 min-w-[88px] items-center justify-center rounded-[5px] bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/15 cursor-pointer"
        >
          {saving === "draft" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            "Save draft"
          )}
        </button>

        {/* A page that is already live publishes straight away: the check
            list below would only be telling the admin things the live page
            has been saying for weeks. */}
        <button
          type="button"
          onClick={() =>
            page.status === "published"
              ? void save("publish")
              : setConfirmPublish(true)
          }
          aria-busy={saving === "publish"}
          className="inline-flex h-8 min-w-[76px] items-center justify-center rounded-[5px] bg-[#fca311] px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-[#e8950c] cursor-pointer"
        >
          {saving === "publish" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            "Publish"
          )}
        </button>
      </header>

      {saveError && (
        <p
          role="alert"
          className="shrink-0 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700"
        >
          {saveError}
        </p>
      )}

      {/* One pane at a time below lg — three columns at phone width would
          leave the preview too narrow to tell you anything. */}
      <div className="flex shrink-0 border-b border-slate-200 bg-white lg:hidden">
        {(["sections", "preview", "settings"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setPanel(tab)}
            aria-pressed={panel === tab}
            className={`flex-1 px-3 py-2.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
              panel === tab
                ? "border-b-2 border-[#fca311] text-slate-900"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ---------------------------------------------------------- */}
      {/* Panes                                                        */}
      {/* ---------------------------------------------------------- */}
      <div className="flex min-h-0 flex-1">
        {/* Left — structure */}
        <aside
          className={`w-full shrink-0 flex-col border-r border-slate-200 bg-white lg:w-[272px] ${
            panel === "sections" ? "flex" : "hidden"
          } lg:flex`}
        >
          <div className="hidden shrink-0 border-b border-slate-200 lg:flex">
            {(
              [
                { id: "sections", label: "Sections", Icon: Layout },
                { id: "settings", label: "Page settings", Icon: SlidersHorizontal },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-pressed={tab === id}
                className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  tab === id
                    ? "border-b-2 border-[#fca311] text-slate-900"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
            {tab === "sections" && kindNote && (
              /*
               * What kind of page this is, said before the tree rather than
               * discovered from the fields: a collection page and an item
               * template both look like ordinary pages here, and the
               * difference decides where the content is actually edited.
               */
              <div
                className={`m-3 rounded-[5px] border px-3 py-2.5 ${
                  kindNote.tone === "violet"
                    ? "border-violet-200 bg-violet-50/70"
                    : "border-sky-200 bg-sky-50/70"
                }`}
              >
                <p
                  className={`flex items-center gap-1.5 text-xs font-bold ${
                    kindNote.tone === "violet"
                      ? "text-violet-900"
                      : "text-sky-900"
                  }`}
                >
                  <kindNote.Icon className="h-3.5 w-3.5 shrink-0" />
                  {kindNote.title}
                </p>
                <p
                  className={`mt-1 text-[11px] leading-snug ${
                    kindNote.tone === "violet"
                      ? "text-violet-800/80"
                      : "text-sky-800/80"
                  }`}
                >
                  {kindNote.body}
                </p>
                <a
                  href={kindNote.href}
                  className={`mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-[5px] bg-white px-3 py-1.5 text-[11px] font-bold ring-1 transition-colors ${
                    kindNote.tone === "violet"
                      ? "text-violet-700 ring-violet-200 hover:bg-violet-50"
                      : "text-sky-700 ring-sky-200 hover:bg-sky-50"
                  }`}
                >
                  <span>Open {kindNote.sourceLabel}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            {tab === "settings" ? (
              <SettingsNav view={settingsView} onSelect={setSettingsView} />
            ) : (
            <SectionTree
              sections={editor.sections}
              selectedKey={editor.selectedKey}
              onSelect={(key) => {
                editor.setSelectedKey(key);
                /* Picking the section itself steps back out of a block or
                   form field that was open inside it, which is what the
                   row above the open one means on every other tree. */
                editor.setOpenItem(null);
                setSelectedGlobal(null);
                setPanel("settings");
              }}
              onReorder={editor.reorder}
              onToggleHidden={editor.toggleHidden}
              onDuplicate={editor.duplicate}
              onRemove={(key) => setRemoveTarget(key)}
              onAdd={(after) => setLibrary({ after })}
              openItem={editor.openItem}
              onOpenItem={(key, index) => {
                editor.setSelectedKey(key);
                editor.setOpenItem(index);
                setPanel("settings");
              }}
              onAddItem={(key) => {
                editor.addItem(key);
                setPanel("settings");
              }}
              onRemoveItem={editor.removeItem}
              onPickProjects={(key) => {
                editor.setSelectedKey(key);
                setPickFor(key);
              }}
              headerId={pageHeaderId}
              selectedGlobal={selectedGlobal}
              globalGroups={
                selectedGlobal
                  ? fieldGroups(
                      sectionDef(
                        GLOBALS.find((g) => g.id === selectedGlobal)!.sectionType
                      )!
                    ).map((group) => group.name)
                  : []
              }
              activeGroup={jumpGroup}
              onSelectGlobal={(id: string | null) => {
                setSelectedGlobal(id);
                if (id?.startsWith("header")) setHeaderVariant(id);
                editor.setSelectedKey(null);
                setJumpGroup(null);
                setPanel("settings");
              }}
              onSelectGroup={(name: string) => {
                setJumpGroup(name);
                setPanel("settings");
              }}
            />
            )}
          </div>
        </aside>

        {/* Centre — the real page */}
        <main
          ref={setPreviewEl}
          className={`min-w-0 flex-1 overflow-y-auto bg-[#e9edf1] p-4 custom-scrollbar ${
            panel === "preview" ? "block" : "hidden"
          } lg:block`}
        >
          {tab === "settings" && draftPage ? (
            <SettingsPreview
              view={settingsView}
              page={draftPage}
              pages={pages}
              heroImage={heroImage}
              heroText={heroText}
            />
          ) : (
          <>
          {templateNote && (
            /*
             * A template page arrives looking finished, which is exactly
             * its risk: the copy reads like copy. This says where the page
             * came from and counts down the sections nobody has touched,
             * so "it looks done" and "it is done" stop being the same
             * sentence. It goes as soon as the last one is edited.
             */
            <div className="mb-3 flex items-start gap-2.5 rounded-xl border-l-2 border-l-[#fca311] border-y border-r border-amber-200/70 bg-[#fffaf1] px-3.5 py-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#fca311]" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900">
                  {templateNote.label
                    ? `${localText(page.title)} was created from the ${templateNote.label} template`
                    : `${localText(page.title)} still shows sample content`}
                </p>
                <p className="mt-0.5 text-[11px] font-normal leading-snug text-slate-600">
                  An amber dot in the list marks a section still holding the
                  template&apos;s placeholder copy. Replace it, then publish
                  — the page stays a draft until you do.
                </p>
              </div>
              <span className="shrink-0 rounded-md bg-white px-2 py-1 text-[11px] font-bold tabular-nums text-slate-600 ring-1 ring-slate-200">
                {templateNote.edited} of {templateNote.total} edited
              </span>
              <button
                type="button"
                onClick={() => setShowTemplateNote(false)}
                aria-label="Dismiss"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/*
            The same choreography the site runs, watching this panel
            instead of the window. refreshKey makes it remeasure when the
            page changes shape under it — a section added, reordered or
            given a taller photograph.
          */}
          <EditorScope>
          <SiteMotion
            scroller={previewEl}
            enabled={motion}
            refreshKey={device}
          >
          <div
            /*
             * Isolated, so the page being edited cannot reach past the
             * canvas. A website stacks its own parts — a header that
             * sticks, a panel that hangs under a filter, a map that
             * numbers its layers to 800 — and those numbers were
             * landing in the editor's own, where they drew over the
             * menus around the canvas.
             */
            className={`nb-editor @container/page isolate mx-auto bg-[#0f1115] shadow-sm transition-[max-width] duration-200 ${
              device === "mobile" ? "max-w-[390px]" : "max-w-none"
            }`}
          >
            {/*
              The header and footer are drawn around the page, because that is
              where they are: editing them anywhere else would mean judging a
              navigation bar against a blank screen.
            */}
            {globalDraft[pageHeaderId] && (
              <GlobalBand
                section={globalDraft[pageHeaderId]}
                label={
                  GLOBALS.find((g) => g.id === pageHeaderId)?.label ?? "Header"
                }
                selected={selectedGlobal === pageHeaderId}
                onSelect={() => {
                  setSelectedGlobal(pageHeaderId);
                  setHeaderVariant(pageHeaderId);
                  editor.setSelectedKey(null);
                  setPanel("settings");
                }}
              />
            )}

            {visibleSections.length === 0 ? (
              /* A new page and a page whose sections are all hidden look the
                 same here but are not the same problem, so they are not told
                 the same thing. */
              <div className="px-6 py-16">
                <div className="mx-auto flex max-w-sm flex-col items-center gap-3 rounded-xl border border-dashed border-white/20 px-6 py-10 text-center">
                  {editor.sections.length === 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setLibrary({ after: null })}
                        aria-label="Add the first section"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#fca311] text-slate-900 transition-colors hover:bg-[#e8950c] cursor-pointer"
                      >
                        <Plus className="h-5 w-5 stroke-[3]" />
                      </button>
                      <p className="text-sm font-bold text-white">
                        This page is empty
                      </p>
                      <p className="text-xs font-normal text-white/50">
                        Add your first section from the library.
                      </p>
                      <button
                        type="button"
                        onClick={() => setLibrary({ after: null })}
                        className="mt-1 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#fca311] px-3.5 text-xs font-bold text-slate-900 transition-colors hover:bg-[#e8950c] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5 stroke-[3]" />
                        <span>Add section</span>
                      </button>
                    </>
                  ) : (
                    <p className="text-xs font-medium text-white/50">
                      Every section on this page is hidden. Unhide one from
                      the left, or add another.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              visibleSections.map((section) => (
                <PreviewSection
                  key={section.key}
                  section={section}
                  record={previewRecord}
                  selected={section.key === editor.selectedKey}
                  activeItem={
                    section.key === editor.selectedKey ? editor.openItem : null
                  }
                  canMoveUp={editor.sections.indexOf(section) > 0}
                  canMoveDown={
                    editor.sections.indexOf(section) < editor.sections.length - 1
                  }
                  onSelect={() => {
                    editor.setSelectedKey(section.key);
                    setPanel("settings");
                  }}
                  onMove={(dir) => editor.move(section.key, dir)}
                  onDuplicate={() => editor.duplicate(section.key)}
                  onHide={() => editor.toggleHidden(section.key)}
                  onRemove={() => setRemoveTarget(section.key)}
                  onAddBelow={() => setLibrary({ after: section.key })}
                />
              ))
            )}

            {globalDraft.footer && (
              <GlobalBand
                section={globalDraft.footer}
                label="Footer"
                selected={selectedGlobal === "footer"}
                onSelect={() => {
                  setSelectedGlobal("footer");
                  editor.setSelectedKey(null);
                  setPanel("settings");
                }}
              />
            )}
          </div>
          </SiteMotion>
          </EditorScope>
          </>
          )}
        </main>

        {/* Right — settings for the selected section */}
        <aside
          className={`w-full shrink-0 flex-col border-l border-slate-200 bg-white lg:w-[300px] ${
            panel === "settings" ? "flex" : "hidden"
          } lg:flex`}
        >
          {tab === "settings" && draftPage ? (
            <SettingsFields
              view={settingsView}
              page={draftPage}
              pages={pages}
              heroText={heroText}
              onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
              onDuplicate={() => setPageAction("duplicate")}
              onUnpublish={() => setPageAction("unpublish")}
              onDelete={() => setPageAction("delete")}
            />
          ) : openGlobal && openGlobalDef && openGlobalSection ? (
            <SettingsPanel
              def={openGlobalDef}
              section={openGlobalSection}
              heading={openGlobal.label}
              scopeNote={openGlobal.scopeNote}
              banner={openGlobal.banner}
              activeGroup={jumpGroup}
              extra={
                openGlobal.sectionType === "header" ? (
                  <div className="px-3 pb-1">
                    <span className="mb-1.5 block text-[11px] font-bold text-slate-600">
                      Editing
                    </span>
                    {/*
                      Both headers are reachable from either one: the admin
                      who just fixed a typo in one will want the other.
                    */}
                    <div className="grid grid-cols-2 gap-1.5 rounded-[5px] border border-slate-200 bg-slate-50 p-1">
                      {HEADER_VARIANTS.map((variant) => {
                        const active = headerVariant === variant.id;
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => {
                              setHeaderVariant(variant.id);
                              setSelectedGlobal(variant.id);
                            }}
                            aria-pressed={active}
                            className={`rounded-[4px] px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? "bg-white text-slate-900 shadow-2xs"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            {variant.id === "header-residential"
                              ? "Residential header"
                              : "Industrial header"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null
              }
              onChange={setGlobalField}
              onRemove={() => undefined}
              openItem={null}
              onOpenItem={() => undefined}
              onAddItem={() => undefined}
              onUpdateItem={() => undefined}
              onRemoveItem={() => undefined}
              onReorderItems={() => undefined}
              onPickProjects={() => undefined}
            />
          ) : editor.selected && def ? (
            <SettingsPanel
              def={def}
              section={editor.selected}
              heading={sectionName(editor.selected, def.label, def.type)}
              /* Only an item-scoped section has linked fields to resolve. */
              linked={
                /* null, not {}, when nothing is being previewed: an empty
                   slot then means "pick a record", not "this one is blank". */
                def.scope !== "item"
                  ? undefined
                  : previewRecord
                    ? linkedValues(def.type, previewRecord)
                    : null
              }
              linkSource={itemSource ?? undefined}
              badge={
                def.scope === "item" &&
                def.fields.some((f) => f.kind === "linked")
                  ? "Linked"
                  : def.type === "contact_form"
                    ? "Form"
                    : def.scope === "collection"
                      ? "Collection"
                      : undefined
              }
              /* A section with no linked fields on an item template is the
                 dangerous one: it looks like page content and is not. */
              notice={
                itemSource &&
                def.scope === "item" &&
                !def.fields.some((f) => f.kind === "linked")
                  ? `This section belongs to the template. Changes appear on every ${itemSource.noun} page.`
                  : undefined
              }
              onChange={(field, value) =>
                editor.updateField(editor.selected!.key, field, value)
              }
              onRemove={() => setRemoveTarget(editor.selected!.key)}
              openItem={editor.openItem}
              onOpenItem={editor.setOpenItem}
              onAddItem={() => editor.addItem(editor.selected!.key)}
              onUpdateItem={(index, field, value) =>
                editor.updateItem(editor.selected!.key, index, field, value)
              }
              onRemoveItem={(index) =>
                editor.removeItem(editor.selected!.key, index)
              }
              onReorderItems={(from, to) =>
                editor.reorderItems(editor.selected!.key, from, to)
              }
              onPickProjects={() => setPickFor(editor.selected!.key)}
            />
          ) : editor.sections.length === 0 ? (
            <StartBuilding
              onAdd={(type) => {
                editor.add(type, null);
                setPanel("settings");
              }}
              onBrowse={() => setLibrary({ after: null })}
            />
          ) : (
            <p className="px-4 py-6 text-xs font-medium text-slate-500">
              Select a section to edit its content.
            </p>
          )}
        </aside>
      </div>

      {/* ---------------------------------------------------------- */}
      {/* Modals                                                       */}
      {/* ---------------------------------------------------------- */}
      <ConfirmationModal
        open={pageAction !== null}
        onClose={() => setPageAction(null)}
        onConfirm={() => void runPageAction()}
        title={
          pageAction === "duplicate"
            ? "Duplicate this page?"
            : pageAction === "unpublish"
              ? "Take this page off the live site?"
              : "Delete this page?"
        }
        message={
          pageAction === "duplicate"
            ? "A draft copy is created with the same sections. Nothing on the live site changes."
            : pageAction === "unpublish"
              ? "Visitors will no longer reach it. The content is kept and you can publish it again."
              : "The page and all of its sections are removed. This cannot be undone."
        }
        confirmText={
          pageAction === "duplicate"
            ? "Duplicate"
            : pageAction === "unpublish"
              ? "Unpublish"
              : "Delete"
        }
      />

      {/*
        The picker is mounted here rather than inside the settings panel so
        the section tree can open the same dialog.
      */}
      {pickTarget && (
        <ProjectPicker
          selected={
            Array.isArray(pickTarget.section.data[pickTarget.field.name])
              ? (pickTarget.section.data[pickTarget.field.name] as string[])
              : []
          }
          max={pickTarget.field.maxItems ?? 3}
          onClose={() => setPickFor(null)}
          onConfirm={(ids) => {
            editor.updateField(pickTarget.section.key, pickTarget.field.name, ids);
            setPickFor(null);
          }}
        />
      )}

      {library !== null && (
      <AddSectionDialog
        belowLabel={
          library?.after
            ? sectionDef(
                editor.sections.find((s) => s.key === library.after)?.type ?? ""
              )?.label
            : undefined
        }
        onClose={() => setLibrary(null)}
        onAdd={(type) => {
          editor.add(type, library?.after ?? null);
          setLibrary(null);
          setPanel("settings");
        }}
      />
      )}

      <ConfirmationModal
        open={confirmExit}
        onClose={() => {
          setConfirmExit(false);
          setLeaveTo(null);
        }}
        onConfirm={() => {
          setConfirmExit(false);
          router.push(
            leaveTo
              ? `/dashboard/website-pages/${leaveTo}`
              : "/dashboard/website-pages"
          );
          setLeaveTo(null);
        }}
        title="Leave without saving?"
        message={`You have unsaved changes on ${localText(
          page.title
        )}. If you leave now, they will be lost.`}
        confirmText="Leave page"
        cancelText="Keep editing"
      />

      <ConfirmationModal
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) editor.remove(removeTarget);
          setRemoveTarget(null);
        }}
        title="Remove section?"
        message="The section and everything in it comes off this page. You can undo straight afterwards."
        confirmText="Remove section"
      />

      {confirmPublish && draftPage && (
        <PublishDialog
          page={draftPage}
          sections={editor.sections}
          headerLabel={
            pageHeaderId === "header-residential"
              ? "Residential header"
              : "Industrial header"
          }
          heroText={heroText}
          busy={saving === "publish"}
          onClose={() => setConfirmPublish(false)}
          onConfirm={(when) => void save("publish", when)}
          onFixSeo={() => {
            setConfirmPublish(false);
            setTab("settings");
            setSettingsView("seo");
          }}
          onFixMenus={() => {
            setConfirmPublish(false);
            setTab("settings");
            setSettingsView("visibility");
          }}
        />
      )}

      <SuccessModal
        open={Boolean(saved)}
        onClose={() => setSaved(null)}
        title={saved?.title ?? ""}
        message={saved?.message ?? ""}
        buttonText="Okay"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function StatusDot({
  status,
  dark = false,
}: {
  status: SitePage["status"];
  dark?: boolean;
}) {
  const live = status === "published";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
        dark
          ? live
            ? "bg-emerald-50 text-emerald-700"
            : "bg-amber-50 text-amber-700"
          : live
            ? "bg-emerald-400/15 text-emerald-300"
            : "bg-amber-400/15 text-amber-300"
      }`}
    >
      <span
        className={`h-1 w-1 rounded-full ${
          live ? "bg-emerald-400" : "bg-amber-400"
        }`}
      />
      {live ? "Published" : "Draft"}
    </span>
  );
}

/** The small-caps divider between the dropdown's two lists. */
function SwitcherLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="mt-1 block px-2 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
      {children}
    </span>
  );
}

/** A section in the preview, with the toolbar that appears once selected. */
function PreviewSection({
  section,
  record,
  selected,
  activeItem,
  canMoveUp,
  canMoveDown,
  onSelect,
  onMove,
  onDuplicate,
  onHide,
  onRemove,
  onAddBelow,
}: {
  section: PageSectionData;
  /** The record an item template is drawn with, if this is one. */
  record: ItemRecord | null;
  selected: boolean;
  /** The repeater row open in the panel, outlined inside this section. */
  activeItem: number | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onSelect: () => void;
  onMove: (direction: -1 | 1) => void;
  onDuplicate: () => void;
  onHide: () => void;
  onRemove: () => void;
  onAddBelow: () => void;
}) {
  const def = sectionDef(section.type);

  return (
    <div
      onClick={onSelect}
      className={`relative cursor-pointer ${
        selected ? "outline outline-2 -outline-offset-2 outline-[#fca311]" : ""
      }`}
    >
      {selected && (
        <>
          <span className="absolute left-0 top-0 z-20 flex -translate-y-full items-center gap-1 bg-[#fca311] px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
            {def?.scope === "item" &&
              def.fields.some((f) => f.kind === "linked") && (
                <Link2 className="h-2.5 w-2.5" aria-hidden />
              )}
            {sectionName(section, def?.label, section.type)}
          </span>

          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-2 top-2 z-20 flex items-center gap-0.5 rounded-[5px] border border-slate-200 bg-white p-0.5 shadow-lg"
          >
            {[
              { Icon: ArrowUp, label: "Move up", run: () => onMove(-1), on: canMoveUp },
              { Icon: ArrowDown, label: "Move down", run: () => onMove(1), on: canMoveDown },
              { Icon: Copy, label: "Duplicate", run: onDuplicate, on: true },
              { Icon: EyeOff, label: "Hide", run: onHide, on: true },
            ].map(({ Icon, label, run, on }) => (
              <button
                key={label}
                type="button"
                onClick={run}
                aria-label={label}
                title={on ? label : `${label} — already at the edge`}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-[4px] transition-colors cursor-pointer ${
                  on
                    ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    : "text-slate-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
            <span className="mx-0.5 h-4 w-px bg-slate-200" />
            <button
              type="button"
              onClick={onRemove}
              aria-label="Delete section"
              title="Delete section"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-rose-500 transition-colors hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </>
      )}

      <SectionRenderer
        section={section}
        activeItem={activeItem}
        record={record}
      />

      {/*
        The + between sections. Adding where you are looking beats scrolling
        back from the bottom of the page to find what you just added.
      */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="group/add absolute inset-x-0 bottom-0 z-10 flex h-5 translate-y-1/2 items-center justify-center"
      >
        <button
          type="button"
          onClick={onAddBelow}
          aria-label={`Add a section below ${def?.label ?? section.type}`}
          title="Add a section here"
          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#fca311] text-slate-900 opacity-0 shadow-md transition-opacity duration-150 group-hover/add:opacity-100 focus-visible:opacity-100 cursor-pointer"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

/**
 * The stored `sections` predate the editor, so older rows carry only a key
 * and type. Fill in what the editor needs without losing their content.
 */
function normalise(page: SitePage): PageSectionData[] {
  return (page.sections ?? []).map((section, index) => {
    const raw = section as unknown as Record<string, unknown>;
    return {
      key: typeof raw.key === "string" ? raw.key : `section-${index}`,
      type: typeof raw.type === "string" ? raw.type : "hero",
      order: typeof raw.order === "number" ? raw.order : index,
      hidden: Boolean(raw.hidden),
      name: typeof raw.name === "string" ? raw.name : undefined,
      sample: Boolean(raw.sample),
      data:
        raw.data && typeof raw.data === "object"
          ? (raw.data as Record<string, unknown>)
          : {},
    };
  });
}

/** A short unique tail for a duplicated page's slug. */
function uniqueSuffix() {
  return Date.now().toString(36);
}

/**
 * The header or footer inside the page preview.
 *
 * It gets the same amber outline and name tag a section does, but no move or
 * delete controls: a page cannot reorder or remove something it shares with
 * every other page.
 */
function GlobalBand({
  section,
  label,
  selected,
  onSelect,
}: {
  section: PageSectionData;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`relative cursor-pointer ${
        selected ? "outline outline-2 -outline-offset-2 outline-[#fca311]" : ""
      }`}
    >
      {selected && (
        <span className="absolute left-0 top-0 z-20 flex -translate-y-full items-center gap-1 bg-[#fca311] px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
          <Globe className="h-2.5 w-2.5" />
          {label} · Global
        </span>
      )}
      <SectionRenderer section={section} activeItem={null} />
    </div>
  );
}
