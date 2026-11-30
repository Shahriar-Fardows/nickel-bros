"use client";

import React, { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { ApiError, api } from "@/lib/api";
import { PageSurface, SitePage, text as localText } from "@/lib/types";

/**
 * Naming a new page.
 *
 * Two things have to be decided before a page can exist — what it is called
 * and where it lives — and both are easier to answer here than on a blank
 * editor screen. Everything else a page carries has a sensible default and
 * is edited later under Page settings, so this stays two questions rather
 * than a form.
 */

const INPUT =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/10";

const LABEL = "mb-1.5 block text-xs font-bold text-slate-700";

const HINT = "mt-1.5 block text-[11px] font-normal leading-snug text-slate-500";

/** Lower case, dashes, nothing a URL would have to escape. */
export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Which part of the site a path belongs to.
 *
 * Read from the path rather than copied from the parent record: the admin
 * has just been shown the URL, and a page at /industrial/… appearing under
 * the Residential tab because of a field they cannot see would be the
 * screen disagreeing with itself.
 */
function surfaceOf(path: string): PageSurface {
  if (path.startsWith("/industrial")) return "industrial";
  if (path.startsWith("/residential")) return "residential";
  return "main";
}

export default function NewPageDialog({
  pages,
  defaultSurface,
  onClose,
  onCreated,
}: {
  /** Every existing page: the parent list, and what a clash is checked against. */
  pages: SitePage[];
  /** The tab the admin is looking at, which is where they probably mean. */
  defaultSurface: PageSurface;
  onClose: () => void;
  onCreated: (page: SitePage) => void;
}) {
  const parents = pages.filter((page) => page.pageType !== "global");

  const [title, setTitle] = useState("");
  const [handle, setHandle] = useState("");
  /* Once the handle has been edited by hand the name stops driving it: an
     admin who shortened the URL did not ask for it back. */
  const [handleEdited, setHandleEdited] = useState(false);
  const [parentId, setParentId] = useState(
    () =>
      parents.find(
        (page) =>
          defaultSurface !== "main" && page.path === `/${defaultSurface}`
      )?._id ?? ""
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* Escape closes it, as it does every other dialog the browser offers. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const parent = parents.find((page) => page._id === parentId);
  const prefix = parent ? `${parent.path}/` : "/";
  const path = `${prefix}${handle}`;

  const clash = handle ? pages.find((page) => page.path === path) : undefined;
  const ready = Boolean(title.trim()) && Boolean(handle) && !clash;

  const create = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      const page = await api.post<SitePage>("/pages", {
        title: { en: title.trim() },
        // The slug is one segment and unique site-wide, so it is the whole
        // path flattened: /industrial/news and /residential/news can coexist.
        slug: slugify(path.replace(/^\//, "").replace(/\//g, "-")),
        path,
        handle,
        parent: parent?._id ?? null,
        surface: surfaceOf(path),
        group: parent?.group ?? "",
        pageType: "content",
        template: "standard",
        /* Blank on purpose: the editor's Add section library is where a page
           gets its shape, and a page pre-filled with layouts nobody chose is
           a page whose first job is deleting things. */
        sections: [],
        status: "draft",
      });
      onCreated(page);
    } catch (err) {
      setBusy(false);
      setError(
        err instanceof ApiError ? err.message : "Could not create the page."
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <form
        role="dialog"
        aria-modal="true"
        aria-label="New page"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
        className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">New page</h2>
            <p className="mt-0.5 text-xs font-normal text-slate-500">
              Give it a name and a web address. Both can be changed later.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <label className="block">
            <span className={LABEL}>Page name</span>
            <input
              type="text"
              value={title}
              autoFocus
              placeholder="Heavy Barge Transport"
              onChange={(e) => {
                setTitle(e.target.value);
                if (!handleEdited) setHandle(slugify(e.target.value));
              }}
              className={INPUT}
            />
            <span className={HINT}>
              Used in the dashboard, the page switcher and the menus.
            </span>
          </label>

          <label className="block">
            <span className={LABEL}>Lives under</span>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className={`${INPUT} cursor-pointer`}
            >
              <option value="">No parent — site root</option>
              {parents.map((page) => (
                <option key={page._id} value={page._id}>
                  {localText(page.title)}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className={LABEL}>Page URL</span>
            <span className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 focus-within:border-slate-400">
              <span className="flex shrink-0 items-center bg-slate-50 px-2.5 text-xs text-slate-500">
                nickelbros.com{prefix}
              </span>
              <input
                type="text"
                value={handle}
                placeholder="heavy-barge-transport"
                onChange={(e) => {
                  setHandleEdited(true);
                  setHandle(slugify(e.target.value));
                }}
                className="min-w-0 flex-1 px-2.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </span>
            {clash ? (
              <span className="mt-1.5 block text-[11px] font-semibold leading-snug text-rose-600">
                {localText(clash.title)} already uses that address. Pick
                another.
              </span>
            ) : (
              <span className={HINT}>
                Letters, numbers and dashes. Changing it later adds a redirect
                automatically.
              </span>
            )}
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-5 py-3.5">
          <p className="text-[11px] font-normal text-slate-500">
            Starts as a draft. Nothing is live until you publish.
          </p>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!ready || busy}
              aria-busy={busy}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#fca311] px-4 text-xs font-bold text-slate-900 transition-colors hover:bg-[#e8950c] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{busy ? "Creating…" : "Create and edit"}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
