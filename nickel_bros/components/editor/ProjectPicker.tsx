"use client";

import React, { useMemo, useState } from "react";
import { Check, Loader2, Search, X } from "lucide-react";
import { fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { Project, text as localText } from "@/lib/types";

/**
 * Picks projects from Industrial Portfolio for a case studies section.
 *
 * It stores ids, not copies. A project renamed or re-photographed in the
 * portfolio changes on the page too, which is the only reason to link rather
 * than retype.
 */
export default function ProjectPicker({
  selected,
  max,
  onClose,
  onConfirm,
}: {
  /** Ids already on the section, pre-ticked when the dialog opens. */
  selected: string[];
  max: number;
  onClose: () => void;
  onConfirm: (ids: string[]) => void;
}) {
  const { items, loading, error } = useCollection<Project>("/projects", {
    limit: 200,
    status: "published",
    sort: "-createdAt",
  });

  const [picked, setPicked] = useState<string[]>(selected);
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("All");
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const sectors = useMemo(() => {
    const found = new Set<string>();
    items.forEach((p) => p.sector && found.add(p.sector));
    return ["All", ...[...found].sort()];
  }, [items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((project) => {
      if (sector !== "All" && project.sector !== sector) return false;
      if (featuredOnly && !project.isFlagship) return false;
      if (!q) return true;
      return (
        localText(project.title).toLowerCase().includes(q) ||
        (project.client ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, query, sector, featuredOnly]);

  const full = picked.length >= max;

  const toggle = (id: string) =>
    setPicked((current) =>
      current.includes(id)
        ? current.filter((x) => x !== id)
        : current.length >= max
          ? current
          : [...current, id]
    );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Select projects from Industrial Portfolio"
        className="flex max-h-[80vh] w-full max-w-[560px] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Select projects from Industrial Portfolio
            </h2>
            <p className="mt-0.5 text-xs font-normal text-slate-500">
              Pick up to {max} projects. Their image, title and summary are
              pulled in automatically and stay in sync.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects"
              aria-label="Search projects"
              className="h-8 w-full rounded-[5px] border border-slate-200 bg-white pl-8 pr-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <label className="sr-only" htmlFor="picker-sector">
            Filter by sector
          </label>
          <select
            id="picker-sector"
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="h-8 shrink-0 rounded-[5px] border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 focus:border-slate-400 focus:outline-none cursor-pointer"
          >
            {sectors.map((name) => (
              <option key={name} value={name}>
                {name === "All" ? "Sector: All" : name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFeaturedOnly((f) => !f)}
            aria-pressed={featuredOnly}
            className={`inline-flex h-8 shrink-0 items-center rounded-[5px] border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              featuredOnly
                ? "border-[#fca311] bg-[#fff4e0] text-slate-900"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Featured only
          </button>
        </div>

        {/* List */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 custom-scrollbar">
          {loading ? (
            <p className="flex items-center justify-center gap-2 py-12 text-xs font-medium text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading projects…
            </p>
          ) : error ? (
            <p role="alert" className="py-12 text-center text-xs font-semibold text-rose-600">
              {error}
            </p>
          ) : visible.length === 0 ? (
            <p className="py-12 text-center text-xs font-medium text-slate-500">
              No published project matches those filters.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {visible.map((project) => {
                const on = picked.includes(project._id);
                /* Past the limit the rest go quiet rather than silently
                   refusing the click. */
                const blocked = full && !on;

                return (
                  <li key={project._id}>
                    <button
                      type="button"
                      onClick={() => toggle(project._id)}
                      disabled={blocked}
                      aria-pressed={on}
                      className={`flex w-full items-center gap-3 rounded-[5px] px-2 py-2 text-left transition-colors ${
                        blocked
                          ? "opacity-40"
                          : "hover:bg-slate-50 cursor-pointer"
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border transition-colors ${
                          on
                            ? "border-[#fca311] bg-[#fca311] text-slate-900"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {on && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>

                      <span className="h-9 w-12 shrink-0 overflow-hidden rounded bg-slate-100">
                        {project.thumbnail?.url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={fileUrl(
                              project.thumbnail.thumbnailUrl || project.thumbnail.url
                            )}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-bold text-slate-900">
                          {localText(project.title) || "Untitled project"}
                        </span>
                        <span className="block truncate text-[11px] text-slate-500">
                          {[project.sector, project.location]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>

                      {project.isFlagship && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Featured
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 px-5 py-3">
          <p className="text-[11px] font-normal text-slate-500">
            <span className="font-semibold text-slate-700">
              {picked.length} of {max} selected
            </span>
            {full && (
              <span className="block">
                Limit reached. Unselect a project to pick another.
              </span>
            )}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 items-center rounded-[5px] border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onConfirm(picked)}
              className="inline-flex h-8 items-center rounded-[5px] bg-[#fca311] px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-[#e8950c] cursor-pointer"
            >
              {picked.length === 1
                ? "Add 1 project"
                : `Add ${picked.length} projects`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
