"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Check,
  Edit3,
  Folder,
  Link2,
  Lock,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import SlideOver from "@/components/ui/SlideOver";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError, fileUrl, getAccessToken } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { MediaAsset, formatBytes } from "@/lib/types";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";

const SORT_OPTIONS = ["A to Z", "Z to A", "Oldest", "Newest"];

/*
 * A picture the site ships with: a file in public/seed rather than an
 * upload. Nearly every photograph on the site is one of these, because
 * an upload takes its address from the host that sent it and one made
 * through localhost is broken for everyone else. They were invisible
 * here until now, which is why this page looked empty.
 */
type SiteFile = {
  url: string;
  name: string;
  folder: string;
  size: number;
  type: "image";
  extension: string;
  modified: string;
  usedBy: string[];
};

/** The two kinds of picture, told apart only where they differ. */
type Row = {
  key: string;
  title: string;
  url: string;
  thumbnailUrl: string;
  size: number;
  type: string;
  origin: "upload" | "site";
  folder: string;
  usedBy: string[];
  modified: string;
  asset?: MediaAsset;
};

/* An icon is a drawing on nothing: cropping it to fill a box cuts it
   in half, so it is shown whole, on white, with room around it. */
const drawing = (url: string) => url.toLowerCase().endsWith(".svg");

/**
 * Copy the address, and say so.
 *
 * Copying is silent by nature — nothing on the page changes and the
 * clipboard is somewhere else — so the button answers for it: the
 * link turns into a tick and the word Copied slides out beside it,
 * then both go back on their own.
 */
function CopyLink({
  copied,
  onCopy,
}: {
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <button
      onClick={onCopy}
      title="Copy link"
      aria-live="polite"
      className={`flex cursor-pointer items-center gap-1 rounded p-0.5 transition-colors duration-200 ${
        copied ? "text-emerald-600" : "text-slate-500 hover:text-slate-900"
      }`}
    >
      <span className="relative block h-4 w-4">
        <Link2
          className={`absolute inset-0 h-4 w-4 stroke-[1.75] transition-all duration-200 ${
            copied ? "scale-50 opacity-0" : "scale-100 opacity-100"
          }`}
        />
        <Check
          className={`absolute inset-0 h-4 w-4 stroke-[2.5] transition-all duration-200 ${
            copied ? "scale-100 opacity-100" : "scale-50 opacity-0"
          }`}
        />
      </span>
      <span
        className={`overflow-hidden whitespace-nowrap text-[11px] font-bold transition-all duration-200 ${
          copied ? "max-w-[60px] opacity-100" : "max-w-0 opacity-0"
        }`}
      >
        Copied
      </span>
    </button>
  );
}

export default function MediaGalleryPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"All" | "image" | "video">("All");
  const [sortBy, setSortBy] = useState("Newest");

  const {
    items: assets,
    loading,
    error,
    reload,
  } = useCollection<MediaAsset>("/media", {
    limit: 200,
    sort: sortBy === "Oldest" ? "createdAt" : "-createdAt",
    ...(typeFilter !== "All" ? { type: typeFilter } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  });

  /* The site's own files, read from the app rather than the API. */
  const [siteFiles, setSiteFiles] = useState<SiteFile[]>([]);
  const [siteError, setSiteError] = useState<string | null>(null);
  const [siteReload, setSiteReload] = useState(0);

  useEffect(() => {
    let live = true;
    fetch("/api/site-media")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body) => {
        if (live) setSiteFiles(body?.data ?? []);
      })
      .catch(() => {
        if (live) setSiteError("Could not read the site's own image files.");
      });
    return () => {
      live = false;
    };
  }, [siteReload]);

  /* Which row last had its link copied, so it can say so. */
  const [copied, setCopied] = useState<string | null>(null);
  const copyLink = (key: string, url: string) => {
    const full = url.startsWith("/") ? window.location.origin + url : fileUrl(url);
    navigator.clipboard?.writeText(full);
    setCopied(key);
    window.setTimeout(
      () => setCopied((was) => (was === key ? null : was)),
      1600
    );
  };

  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  // Add / edit drawer
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [videoLink, setVideoLink] = useState("");
  const [fileName, setFileName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [titleError, setTitleError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Confirmations
  const [confirm, setConfirm] = useState<null | "add" | "delete">(null);
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);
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

  /*
   * The two sources as one list.
   *
   * The API does the searching and sorting for what it holds; the
   * site's own files are in hand already, so the same search and the
   * same order are applied to them here rather than asked for twice.
   */
  const visible = useMemo<Row[]>(() => {
    const uploads: Row[] = assets.map((asset) => ({
      key: `upload:${asset._id}`,
      title: asset.alt || asset.originalName,
      url: asset.url,
      thumbnailUrl: asset.thumbnailUrl || asset.url,
      size: asset.size,
      type: asset.type,
      origin: "upload",
      folder: asset.folder ?? "library",
      usedBy: [],
      modified: asset.createdAt ?? "",
      asset,
    }));

    const needle = search.trim().toLowerCase();
    const mine: Row[] = siteFiles
      .filter((file) => typeFilter === "All" || typeFilter === file.type)
      .filter(
        (file) =>
          !needle ||
          file.name.toLowerCase().includes(needle) ||
          file.folder.toLowerCase().includes(needle)
      )
      .map((file) => ({
        key: `site:${file.url}`,
        title: file.name,
        url: file.url,
        thumbnailUrl: file.url,
        size: file.size,
        type: file.type,
        origin: "site",
        folder: file.folder,
        usedBy: file.usedBy,
        modified: file.modified,
      }));

    const all = [...uploads, ...mine];
    if (sortBy === "A to Z") {
      return all.sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === "Z to A") {
      return all.sort((a, b) => b.title.localeCompare(a.title));
    }
    const order = sortBy === "Oldest" ? 1 : -1;
    return all.sort(
      (a, b) => order * a.modified.localeCompare(b.modified)
    );
  }, [assets, siteFiles, search, typeFilter, sortBy]);

  const openAdd = () => {
    setEditingId(null);
    setTitle("");
    setVideoLink("");
    setFileName("");
    setSelectedFile(null);
    setTitleError(false);
    setSaveError(null);
    setShowDrawer(true);
  };

  const openEdit = (asset: MediaAsset) => {
    setEditingId(asset._id);
    setTitle(asset.alt || asset.originalName);
    setVideoLink("");
    setFileName("");
    setSelectedFile(null);
    setTitleError(false);
    setSaveError(null);
    setShowDrawer(true);
  };

  const commitSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    const name = title.trim();

    try {
      if (editingId) {
        // Editing only renames the asset; replacing the file means a new upload.
        await api.patch(`/media/${editingId}`, { alt: name });
      } else {
        if (!selectedFile) {
          setSaveError("Choose a file to upload.");
          setConfirm(null);
          setSaving(false);
          return;
        }
        const form = new FormData();
        form.append("files", selectedFile);
        form.append("alt", name);
        form.append("folder", "library");
        await api.post("/media", form);
      }

      setConfirm(null);
      setShowDrawer(false);
      reload();
      setSuccess({
        title: editingId ? "Changes Saved Successfully!" : "Media Added Successfully!",
        message: editingId ? (
          "Your changes has been saved sucessfully!"
        ) : (
          <>
            You have successfully added{" "}
            <strong className="font-extrabold text-slate-900">{name}</strong>.
          </>
        ),
      });
    } catch (err) {
      setConfirm(null);
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the media."
      );
    } finally {
      setSaving(false);
    }
  };

  /*
   * Deleting.
   *
   * An upload is the API's to remove, file and record together. One of
   * the site's own files is a file in this app's public folder, so the
   * app removes it — which works where the files can be written, on a
   * developer's machine, and is refused on the live site, where they
   * are part of the deployment. The answer from there says so.
   */
  const commitDelete = async () => {
    if (!deleteTarget) return;
    const name = deleteTarget.title;
    try {
      if (deleteTarget.origin === "site") {
        const res = await fetch(
          `/api/site-media?url=${encodeURIComponent(deleteTarget.url)}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${getAccessToken() ?? ""}` },
          }
        );
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error || "Could not delete that file.");
        }
        setSiteReload((round) => round + 1);
      } else {
        await api.delete(`/media/${deleteTarget.asset!._id}`);
        reload();
      }
      setConfirm(null);
      setDeleteTarget(null);
      setSuccess({
        title: "Media Deleted Successfully!",
        message: (
          <>
            You have successfully deleted{" "}
            <strong className="font-extrabold text-slate-900">{name}</strong>.
          </>
        ),
      });
    } catch (err) {
      setConfirm(null);
      setDeleteTarget(null);
      setSaveError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Could not delete the media."
      );
    }
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Media Gallery
          </h1>
          <p className="mt-1 max-w-[640px] text-xs sm:text-sm font-normal leading-relaxed text-slate-500">
            Every picture the site shows: the files it ships with, in
            public/seed, and anything uploaded here. Uploads are
            auto-compressed to keep pages under the three-second load target.
          </p>
        </div>

        <button
          onClick={openAdd}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#fca311] px-6 text-sm font-extrabold text-slate-900 shadow-xs transition-colors duration-150 hover:bg-[#e8950c] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[3]" />
          <span>New New Media</span>
        </button>
      </div>

      {/* Toolbar */}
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
            <div className="absolute left-0 z-50 mt-2 w-44 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-100">
              {(["All", "image", "video"] as const).map((option) => (
                <button
                  key={option}
                  onClick={() => {
                    setTypeFilter(option);
                    setShowFilter(false);
                  }}
                  className={`w-full cursor-pointer rounded-lg px-3.5 py-2 text-left text-xs font-semibold transition ${
                    typeFilter === option
                      ? "bg-slate-100 text-slate-900"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="capitalize">{option}</span>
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
            <div className="absolute left-0 z-50 mt-2 w-44 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-100">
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

      {siteError && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800"
        >
          {siteError}
        </p>
      )}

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
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-[#f8fafc]">
                <th className="px-6 py-4 text-sm font-bold text-slate-900">Image Title</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-900">File Size</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-900">Asset Type</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-900">Used On</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm font-medium text-slate-400">
                    Loading media…
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm font-semibold text-rose-600">
                    {error}
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm font-medium text-slate-400">
                    No media yet. Upload your first asset.
                  </td>
                </tr>
              ) : (
                visible.map((row) => (
                  <tr key={row.key} className="transition-colors duration-150 hover:bg-slate-50/60">
                    <td className="px-6 py-2">
                      <div className="flex items-center gap-3.5">
                        {/* Big enough to tell two photographs apart. At the
                           20x28 it used to be, every row looked the same. */}
                        <div
                          className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-md border border-slate-200 ${
                            drawing(row.url) ? "bg-white p-1.5" : "bg-slate-100"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={fileUrl(row.thumbnailUrl)}
                            alt=""
                            loading="lazy"
                            className={`h-full w-full ${
                              drawing(row.url) ? "object-contain" : "object-cover"
                            }`}
                          />
                        </div>
                        <span className="truncate text-sm font-normal text-slate-800">
                          {row.title}
                        </span>
                        {row.origin === "site" && (
                          <span
                            title={`Ships with the site — public/seed/${row.folder}`}
                            className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500"
                          >
                            Site file
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-2 text-sm font-normal tabular-nums text-slate-800">
                      {formatBytes(row.size)}
                    </td>
                    <td className="px-6 py-2 text-sm font-normal text-slate-800">
                      <span className="capitalize">{row.type}</span>
                    </td>
                    <td className="px-6 py-2 text-sm font-normal text-slate-600">
                      {row.usedBy.length === 0 ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <span title={row.usedBy.join(", ")}>
                          {row.usedBy.length === 1
                            ? row.usedBy[0]
                            : `${row.usedBy.length} places`}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-2">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => {
                            setDeleteTarget(row);
                            setConfirm("delete");
                          }}
                          title={
                            row.origin === "site"
                              ? "Delete this file from the site"
                              : "Delete media"
                          }
                          className="cursor-pointer rounded p-0.5 text-rose-500 transition-colors hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4 stroke-[1.75]" />
                        </button>
                        {row.asset ? (
                          <button
                            onClick={() => openEdit(row.asset!)}
                            title="Edit media"
                            className="cursor-pointer rounded p-0.5 text-slate-500 transition-colors hover:text-slate-900"
                          >
                            <Edit3 className="h-4 w-4 stroke-[1.75]" />
                          </button>
                        ) : (
                          <span
                            title="A site file is renamed in the code, not here"
                            className="rounded p-0.5 text-slate-300"
                          >
                            <Lock className="h-4 w-4 stroke-[1.75]" />
                          </span>
                        )}
                        <CopyLink
                          copied={copied === row.key}
                          onCopy={() => copyLink(row.key, row.url)}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table></WideOnly>

          <RecordList empty="No media uploaded yet.">
            {!loading &&
              !error &&
              visible.map((row) => (
                <RecordRow
                  key={row.key}
                  thumbnail={{ url: row.url, thumbnailUrl: row.thumbnailUrl }}
                  title={row.title}
                  value={formatBytes(row.size)}
                  meta={[
                    <span key="type" className="capitalize">
                      {row.type}
                    </span>,
                    <span key="origin">
                      {row.origin === "site" ? "Site file" : "Uploaded"}
                    </span>,
                  ]}
                  actions={
                    <>
                      <button
                        onClick={() => {
                          setDeleteTarget(row);
                          setConfirm("delete");
                        }}
                        title="Delete media"
                        className={`${RECORD_ACTION} text-rose-400 hover:bg-rose-50 hover:text-rose-600`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      {row.asset && (
                        <button
                          onClick={() => openEdit(row.asset!)}
                          title="Edit media"
                          className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => copyLink(row.key, row.url)}
                        title="Copy link"
                        className={`${RECORD_ACTION} ${
                          copied === row.key
                            ? "text-emerald-600"
                            : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                      >
                        {copied === row.key ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Link2 className="h-4 w-4" />
                        )}
                      </button>
                    </>
                  }
                />
              ))}
          </RecordList>
        </TableFrame>
      </div>

      {/* Add / edit drawer */}
      <SlideOver
        open={showDrawer}
        onClose={() => setShowDrawer(false)}
        title={editingId ? "Edit Media" : "Add New Media"}
      >
        <div className="space-y-6 pt-2">
          <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <div>
              <label
                htmlFor="media-title"
                className="mb-2 block text-xs font-extrabold text-slate-900"
              >
                Title
              </label>
              <input
                id="media-title"
                type="text"
                placeholder="Enter Media Tiltle"
                value={title}
                aria-invalid={titleError}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleError(false);
                }}
                className={`h-12 w-full rounded-xl border bg-white px-4 text-sm font-medium text-slate-800 transition-colors duration-150 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  titleError
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                    : "border-slate-200 focus:border-slate-400 focus:ring-slate-900/10"
                }`}
              />
              {titleError && (
                <p className="mt-1.5 text-[11px] font-medium text-rose-600">
                  Please enter a media title.
                </p>
              )}
            </div>

            <div>
              <span className="mb-2 block text-xs font-extrabold text-slate-900">
                Upload Image
              </span>
              <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-6 text-center">
                <Folder className="h-6 w-6 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  Drop photos here or click to browse
                </p>
                <p className="mt-0.5 text-xs font-normal text-slate-500">
                  Drop photos here.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setSelectedFile(file);
                    setFileName(file?.name ?? "");
                    if (file && !title.trim()) setTitle(file.name);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 cursor-pointer rounded-lg bg-[#1e293b] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  Choose Files
                </button>
                {fileName && (
                  <p className="mt-2 max-w-full truncate text-xs font-medium text-slate-600">
                    {fileName}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4">
              <h3 className="text-xs font-extrabold text-slate-900">
                Upload Video (if any)
              </h3>
              <label
                htmlFor="media-video-link"
                className="mt-2 block text-sm font-normal text-slate-700"
              >
                Paste youtube video embedded link
              </label>
              <input
                id="media-video-link"
                type="url"
                placeholder="Paste link"
                value={videoLink}
                onChange={(e) => setVideoLink(e.target.value)}
                className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors duration-150 placeholder:font-normal placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (!title.trim()) {
                  setTitleError(true);
                  document.getElementById("media-title")?.focus();
                  return;
                }
                setConfirm("add");
              }}
              className="inline-flex h-12 min-w-[200px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#fca311] px-8 text-sm font-extrabold text-slate-900 shadow-sm transition duration-150 hover:bg-[#e8950c]"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              <span>{editingId ? "Save Changes" : "Add New Media"}</span>
            </button>
          </div>
        </div>
      </SlideOver>

      {/* Confirmations */}
      <ConfirmationModal
        open={confirm === "add"}
        onClose={() => setConfirm(null)}
        onConfirm={commitSave}
        title={editingId ? "Save Changes?" : "Add Media?"}
        message={
          <>
            You are about to {editingId ? "save changes to" : "add"}{" "}
            <strong className="font-extrabold text-slate-900">
              {title.trim() || "this media"}
            </strong>
            . Would you want to proceed with this?
          </>
        }
        confirmText={editingId ? "Save Changes" : "Add Media"}
      />

      <ConfirmationModal
        open={confirm === "delete"}
        onClose={() => {
          setConfirm(null);
          setDeleteTarget(null);
        }}
        onConfirm={commitDelete}
        title="Delete Media?"
        message={
          <>
            You are about to delete{" "}
            <strong className="font-extrabold text-slate-900">
              {deleteTarget?.title ?? ""}
            </strong>
            . Would you want to proceed with this?
            {deleteTarget?.origin === "site" && (
              <>
                {" "}
                This one ships with the site, so it is the file itself that
                goes — on this machine. Push the change to take it off the
                live site.
                {deleteTarget.usedBy.length > 0 && (
                  <>
                    {" "}
                    <strong className="font-extrabold text-rose-700">
                      It is shown on {deleteTarget.usedBy.join(", ")}
                    </strong>
                    , which will lose the picture.
                  </>
                )}
              </>
            )}
          </>
        }
        confirmText="Delete Media"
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
