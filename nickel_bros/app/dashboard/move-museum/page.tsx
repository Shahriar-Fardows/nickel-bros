"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  Edit3,
  Eye,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import MuseumPreview from "@/components/museum/MuseumPreview";
import { api, ApiError, fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { MuseumProject, formatDate, text as localText } from "@/lib/types";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";

type TabKey = "All" | "Residential" | "Insdustrial";

const SORT_OPTIONS = ["A to Z", "Z to A", "Oldest", "Newest"];

export default function MoveMuseumPage() {
  const router = useRouter();
  const {
    items: projects,
    loading,
    error,
    reload,
  } = useCollection<MuseumProject>("/museum-projects", {
    limit: 200,
    sort: "-createdAt",
  });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("Newest");

  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  const [previewProject, setPreviewProject] = useState<MuseumProject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MuseumProject | null>(null);
  const [success, setSuccess] = useState<null | { title: string; message: React.ReactNode }>(
    null
  );

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setShowFilter(false);
      }
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setShowSort(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  /** The byline: a populated author, the free-text override, or a dash. */
  const publishedBy = (project: MuseumProject) => {
    if (typeof project.author === "object" && project.author)
      return project.author.name;
    return project.authorName?.trim() || "\u2014";
  };

  const businessLabel = (project: MuseumProject) =>
    project.business === "industrial"
      ? "Industrial"
      : project.business === "residential"
        ? "Residential"
        : "Both";

  // `both` counts on either side — it is published to both businesses.
  const counts = useMemo(
    () => ({
      All: projects.length,
      Residential: projects.filter((p) => p.business !== "industrial").length,
      Insdustrial: projects.filter((p) => p.business !== "residential").length,
    }),
    [projects]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = projects;
    if (activeTab === "Residential")
      list = list.filter((p) => p.business !== "industrial");
    if (activeTab === "Insdustrial")
      list = list.filter((p) => p.business !== "residential");
    if (q) {
      list = list.filter(
        (p) =>
          localText(p.title).toLowerCase().includes(q) ||
          localText(p.description).toLowerCase().includes(q) ||
          publishedBy(p).toLowerCase().includes(q)
      );
    }
    if (sortBy === "A to Z")
      list = [...list].sort((a, b) =>
        localText(a.title).localeCompare(localText(b.title))
      );
    if (sortBy === "Z to A")
      list = [...list].sort((a, b) =>
        localText(b.title).localeCompare(localText(a.title))
      );
    if (sortBy === "Oldest")
      list = [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (sortBy === "Newest")
      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list;
  }, [projects, activeTab, search, sortBy]);

  const commitDelete = async () => {
    if (!deleteTarget) return;
    const name = localText(deleteTarget.title);
    try {
      await api.delete(`/museum-projects/${deleteTarget._id}`);
      setDeleteTarget(null);
      reload();
      setSuccess({
        title: "Project Deleted Successfully!",
        message: (
          <>
            You have successfully deleted{" "}
            <strong className="font-extrabold text-slate-900">{name}</strong>.
          </>
        ),
      });
    } catch (err) {
      setDeleteTarget(null);
      setSaveError(
        err instanceof ApiError ? err.message : "Could not delete the project."
      );
    }
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Nickel Bros Move Museum
          </h1>
          <p className="mt-1 max-w-[660px] text-xs sm:text-sm font-normal leading-relaxed text-slate-500">
            Nickel Bros Move Museum workflow for editorial content — in-depth
            analyses of house move tours, storage lot tours, workshops, and
            major-move announcements.
          </p>
        </div>

        <Link
          href="/dashboard/move-museum/add"
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#fca311] px-6 text-sm font-extrabold text-slate-900 shadow-xs transition-colors duration-150 hover:bg-[#e8950c] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[3]" />
          <span>Add a New Project</span>
        </Link>
      </div>

      {/* Tabs + toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white p-1 shadow-2xs">
          {(["All", "Residential", "Insdustrial"] as const).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    isActive ? "bg-slate-100 text-slate-700" : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {counts[tab]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setShowFilter((v) => !v);
                setShowSort(false);
              }}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              <span>Filter by</span>
              <SlidersHorizontal className="h-4 w-4 text-slate-400" />
            </button>
            {showFilter && (
              <div className="absolute right-0 z-50 mt-2 w-44 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-100">
                {(["All", "Residential", "Insdustrial"] as const).map((option) => (
                  <button
                    key={option}
                    onClick={() => {
                      setActiveTab(option);
                      setShowFilter(false);
                    }}
                    className={`w-full cursor-pointer rounded-lg px-3.5 py-2 text-left text-xs font-semibold transition ${
                      activeTab === option
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative" ref={sortRef}>
            <button
              onClick={() => {
                setShowSort((v) => !v);
                setShowFilter(false);
              }}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              <span>Sort by</span>
              <ArrowUpDown className="h-4 w-4 text-slate-400" />
            </button>
            {showSort && (
              <div className="absolute right-0 z-50 mt-2 w-44 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-100">
                {SORT_OPTIONS.map((option) => (
                  <button
                    key={option}
                    onClick={() => {
                      setSortBy(option);
                      setShowSort(false);
                    }}
                    className={`w-full cursor-pointer rounded-lg px-3.5 py-2 text-left text-xs font-semibold transition ${
                      sortBy === option
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-xs sm:text-sm font-medium text-slate-800 shadow-2xs transition placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {saveError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {saveError}
        </p>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        <TableFrame>
          <WideOnly>
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-[#f8fafc]">
                <th className="px-6 py-4 text-sm font-bold text-slate-900">
                  {activeTab === "All" ? "Title" : "Case study Title"}
                </th>
                <th className="px-6 py-4 text-sm font-bold text-slate-900">Description</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-900">Date Published</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-900">Published By</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-900">Business</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm font-medium text-slate-400">
                    Loading projects\u2026
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm font-semibold text-rose-600">
                    {error}
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm font-medium text-slate-500">
                    {projects.length === 0
                      ? "No projects in the museum yet."
                      : "No projects match your search."}
                  </td>
                </tr>
              ) : (
                visible.map((project) => (
                  <tr key={project._id} className="transition-colors duration-150 hover:bg-slate-50/60">
                    <td className="px-6 py-2.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-5 w-7 shrink-0 overflow-hidden rounded bg-slate-100">
                          {project.coverImage?.url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={fileUrl(
                                project.coverImage.thumbnailUrl ||
                                  project.coverImage.url
                              )}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <Link
                          href={`/dashboard/move-museum/${project._id}`}
                          className="text-sm font-normal text-slate-800 transition-colors hover:text-[#fca311]"
                        >
                          {localText(project.title)}
                        </Link>
                      </div>
                    </td>
                    <td className="max-w-[280px] truncate px-6 py-2.5 text-sm font-normal text-slate-700">
                      {localText(project.description)}
                    </td>
                    <td className="px-6 py-2.5 text-sm font-normal tabular-nums text-slate-800">
                      {formatDate(project.publishedAt || project.createdAt)}
                    </td>
                    <td className="px-6 py-2.5 text-sm font-normal text-slate-800">
                      {publishedBy(project)}
                    </td>
                    <td className="px-6 py-2.5 text-sm font-normal text-slate-800">
                      {businessLabel(project)}
                    </td>
                    <td className="px-6 py-2.5">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setPreviewProject(project)}
                          title="Preview project"
                          className="cursor-pointer rounded p-0.5 text-slate-500 transition-colors hover:text-slate-900"
                        >
                          <Eye className="h-4 w-4 stroke-[1.75]" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(project)}
                          title="Delete project"
                          className="cursor-pointer rounded p-0.5 text-rose-500 transition-colors hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4 stroke-[1.75]" />
                        </button>
                        <button
                          onClick={() => router.push(`/dashboard/move-museum/${project._id}/edit`)}
                          title="Edit project"
                          className="cursor-pointer rounded p-0.5 text-slate-500 transition-colors hover:text-slate-900"
                        >
                          <Edit3 className="h-4 w-4 stroke-[1.75]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table></WideOnly>

          <RecordList empty="No projects in the museum yet.">
            {!loading &&
              !error &&
              visible.map((project) => (
                <RecordRow
                  key={project._id}
                  href={`/dashboard/move-museum/${project._id}`}
                  thumbnail={project.coverImage}
                  title={localText(project.title)}
                  value={formatDate(project.publishedAt || project.createdAt)}
                  meta={[publishedBy(project), businessLabel(project)]}
                  actions={
                    <>
                      <button
                        onClick={() => setPreviewProject(project)}
                        title="Preview project"
                        className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(project)}
                        title="Delete project"
                        className={`${RECORD_ACTION} text-rose-500 hover:bg-rose-50 hover:text-rose-700`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() =>
                          router.push(`/dashboard/move-museum/${project._id}/edit`)
                        }
                        title="Edit project"
                        className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                    </>
                  }
                />
              ))}
          </RecordList>
        </TableFrame>
      </div>

      <MuseumPreview
        project={previewProject}
        onClose={() => setPreviewProject(null)}
      />

      <ConfirmationModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={commitDelete}
        title="Delete From Museum?"
        message={
          <>
            You are about to delete{" "}
            <strong className="font-extrabold text-slate-900">
              {localText(deleteTarget?.title)}
            </strong>
            . Would you want to proceed with this?
          </>
        }
        confirmText="Delete Project"
      />

      <SuccessModal
        open={Boolean(success)}
        onClose={() => setSuccess(null)}
        title={success?.title ?? ""}
        message={success?.message ?? ""}
        buttonText="Okay"
      />
    </div>
  );
}
