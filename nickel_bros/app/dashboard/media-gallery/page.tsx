"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Edit3,
  Folder,
  Link2,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import SlideOver from "@/components/ui/SlideOver";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError, fileUrl } from "@/lib/api";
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
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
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

  const visible = useMemo(() => {
    if (sortBy === "A to Z") {
      return [...assets].sort((a, b) =>
        (a.alt || a.originalName).localeCompare(b.alt || b.originalName)
      );
    }
    if (sortBy === "Z to A") {
      return [...assets].sort((a, b) =>
        (b.alt || b.originalName).localeCompare(a.alt || a.originalName)
      );
    }
    return assets;
  }, [assets, sortBy]);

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

  const commitDelete = async () => {
    if (!deleteTarget) return;
    const name = deleteTarget.alt || deleteTarget.originalName;
    try {
      await api.delete(`/media/${deleteTarget._id}`);
      setConfirm(null);
      setDeleteTarget(null);
      reload();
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
        err instanceof ApiError ? err.message : "Could not delete the media."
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
            Upload and manage photos, video, and drone footage. Assets are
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
                <th className="px-6 py-4 text-sm font-bold text-slate-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-sm font-medium text-slate-400">
                    Loading media…
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-sm font-semibold text-rose-600">
                    {error}
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-sm font-medium text-slate-400">
                    No media yet. Upload your first asset.
                  </td>
                </tr>
              ) : (
                visible.map((asset) => (
                  <tr key={asset.id} className="transition-colors duration-150 hover:bg-slate-50/60">
                    <td className="px-6 py-2.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-5 w-7 shrink-0 overflow-hidden rounded bg-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={fileUrl(asset.thumbnailUrl || asset.url)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="text-sm font-normal text-slate-800">
                          {asset.alt || asset.originalName}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-2.5 text-sm font-normal tabular-nums text-slate-800">
                      {formatBytes(asset.size)}
                    </td>
                    <td className="px-6 py-2.5 text-sm font-normal text-slate-800">
                      <span className="capitalize">{asset.type}</span>
                    </td>
                    <td className="px-6 py-2.5">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => {
                            setDeleteTarget(asset);
                            setConfirm("delete");
                          }}
                          title="Delete media"
                          className="cursor-pointer rounded p-0.5 text-rose-500 transition-colors hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4 stroke-[1.75]" />
                        </button>
                        <button
                          onClick={() => openEdit(asset)}
                          title="Edit media"
                          className="cursor-pointer rounded p-0.5 text-slate-500 transition-colors hover:text-slate-900"
                        >
                          <Edit3 className="h-4 w-4 stroke-[1.75]" />
                        </button>
                        <button
                          onClick={() => navigator.clipboard?.writeText(fileUrl(asset.url))}
                          title="Copy link"
                          className="cursor-pointer rounded p-0.5 text-slate-500 transition-colors hover:text-slate-900"
                        >
                          <Link2 className="h-4 w-4 stroke-[1.75]" />
                        </button>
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
              visible.map((asset) => (
                <RecordRow
                  key={asset._id}
                  thumbnail={{ url: asset.url, thumbnailUrl: asset.thumbnailUrl }}
                  title={asset.alt || asset.originalName}
                  value={formatBytes(asset.size)}
                  meta={[<span key="type" className="capitalize">{asset.type}</span>]}
                  actions={
                    <>
                      <button
                        onClick={() => setDeleteTarget(asset)}
                        title="Delete media"
                        className={`${RECORD_ACTION} text-rose-400 hover:bg-rose-50 hover:text-rose-600`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => openEdit(asset)}
                        title="Edit media"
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
              {deleteTarget ? deleteTarget.alt || deleteTarget.originalName : ""}
            </strong>
            . Would you want to proceed with this?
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
