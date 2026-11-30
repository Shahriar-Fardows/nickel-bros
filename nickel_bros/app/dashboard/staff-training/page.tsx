"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  X,
  Folder,
  Link2,
  Save,
  Calendar,
} from "lucide-react";
import SlideOver from "@/components/ui/SlideOver";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError, fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import {
  TrainingMaterial,
  text as localText,
  toLocalized,
  formatBytes,
} from "@/lib/types";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";

export default function StaffTrainingPage() {
  const [activeTab, setActiveTab] = useState<"document" | "video">("document");
  const {
    items: materials,
    loading,
    error,
    reload,
  } = useCollection<TrainingMaterial>("/training-materials", {
    limit: 200,
    sort: "-createdAt",
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Toolbar popover states
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [selectedSort, setSelectedSort] = useState<string>("Newest");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  // Modal dialog states
  const [showAddModal, setShowAddModal] = useState(false);
  const [editTarget, setEditTarget] = useState<TrainingMaterial | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrainingMaterial | null>(null);

  // Popup Alert/Success Modal states
  const [successModalData, setSuccessModalData] = useState<{
    open: boolean;
    title: string;
    message: string;
  }>({
    open: false,
    title: "",
    message: "",
  });

  // Form states for Add / Edit
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    videoLink: "",
    fileName: "",
  });

  // Close popovers on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setShowFilter(false);
      }
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setShowSort(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live Tab Counts
  const documentCount = useMemo(
    () => materials.filter((m) => m.type === "document").length,
    [materials]
  );
  const videoCount = useMemo(
    () => materials.filter((m) => m.type === "video").length,
    [materials]
  );

  // Filter & Sort Materials
  const filteredMaterials = useMemo(() => {
    return materials
      .filter((item) => {
        // Tab Filter
        if (item.type !== activeTab) return false;

        // Search Filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesTitle = localText(item.title).toLowerCase().includes(q);
          const matchesDesc = localText(item.description)
            .toLowerCase()
            .includes(q);
          if (!matchesTitle && !matchesDesc) return false;
        }

        // Date Filter
        if (startDate && item.createdAt < startDate) return false;
        if (endDate && item.createdAt > endDate) return false;

        return true;
      })
      .sort((a, b) => {
        if (selectedSort === "A to Z")
          return localText(a.title).localeCompare(localText(b.title));
        if (selectedSort === "Z to A")
          return localText(b.title).localeCompare(localText(a.title));
        if (selectedSort === "Oldest")
          return a.createdAt.localeCompare(b.createdAt);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [materials, activeTab, searchQuery, selectedSort, startDate, endDate]);

  // Handlers
  const handleOpenAdd = () => {
    setFormData({ title: "", description: "", videoLink: "", fileName: "" });
    setShowAddModal(true);
  };

  const handleOpenEdit = (material: TrainingMaterial) => {
    setEditTarget(material);
    setSaveError(null);
    setFormData({
      title: localText(material.title),
      description: localText(material.description),
      videoLink: material.videoUrl || "",
      fileName: "",
    });
  };

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!formData.title.trim()) {
      setSaveError("Please enter a title.");
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      await api.post("/training-materials", {
        title: toLocalized(formData.title.trim()),
        description: toLocalized(formData.description.trim()),
        videoUrl: formData.videoLink.trim(),
        type: formData.videoLink.trim() ? "video" : activeTab,
        status: "published",
      });
      setShowAddModal(false);
      reload();
      setSuccessModalData({
        open: true,
        title: "Training Material Added",
        message: "The new training material has been saved successfully.",
      });
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the material."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || saving) return;

    setSaving(true);
    setSaveError(null);
    try {
      await api.patch(`/training-materials/${editTarget._id}`, {
        title: toLocalized(formData.title.trim()),
        description: toLocalized(formData.description.trim()),
        videoUrl: formData.videoLink.trim(),
      });
      setEditTarget(null);
      reload();
      setSuccessModalData({
        open: true,
        title: "Training Material Saved",
        message: "The training material changes have been saved successfully.",
      });
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the changes."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/training-materials/${deleteTarget._id}`);
      setDeleteTarget(null);
      reload();
      setSuccessModalData({
        open: true,
        title: "Training Material Deleted",
        message: "The training material has been successfully deleted.",
      });
    } catch (err) {
      setDeleteTarget(null);
      setSaveError(
        err instanceof ApiError ? err.message : "Could not delete the material."
      );
    }
  };

  const handleCopyLink = (material: TrainingMaterial) => {
    const link =
      material.videoUrl ||
      fileUrl(material.file?.url) ||
      `${window.location.origin}/dashboard/staff-training#${material.slug}`;
    navigator.clipboard.writeText(link);
    setSuccessModalData({
      open: true,
      title: "Link Copied",
      message: "The training material link has been copied to your clipboard.",
    });
  };

  const sortOptions = ["A to Z", "Z to A", "Oldest", "Newest"];

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Page Header (Exact match for Screenshot #2 & #3) */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Staff Training
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-normal mt-1 max-w-3xl leading-relaxed">
            Recorded sessions covering the full publishing workflow. New team members work through these before receiving publish rights.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Add New Training Materials</span>
        </button>
      </div>

      {/* Toolbar & Filter Tabs Bar (Exact match for Screenshot #2 & #3) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left Side: Filter Tabs (Documents 20 | Videos 10) */}
        <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1 lg:pb-0">
          <div className="flex items-center bg-slate-100/80 p-1 rounded-xl gap-1">
            {/* Documents Tab */}
            <button
              onClick={() => setActiveTab("document")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "document"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
              }`}
            >
              <span>Documents</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === "document"
                    ? "bg-slate-100 text-slate-700"
                    : "bg-slate-200/60 text-slate-600"
                }`}
              >
                {documentCount}
              </span>
            </button>

            {/* Videos Tab */}
            <button
              onClick={() => setActiveTab("video")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "video"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
              }`}
            >
              <span>Videos</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === "video"
                    ? "bg-slate-100 text-slate-700"
                    : "bg-slate-200/60 text-slate-600"
                }`}
              >
                {videoCount}
              </span>
            </button>
          </div>
        </div>

        {/* Right Side: Filter by, Sort by, and Search Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 flex-wrap sm:flex-nowrap">
          {/* Filter Popover Dropdown */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setShowFilter(!showFilter);
                setShowSort(false);
              }}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition cursor-pointer shadow-2xs"
            >
              <span>Filter by</span>
              <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            </button>

            {showFilter && (
              <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-[340px] bg-white rounded-2xl shadow-xl border border-slate-200/90 p-5 z-50 space-y-4 animate-in fade-in zoom-in-95 duration-100">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-900 mb-1.5">
                      Start Date
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        placeholder="DD/MM/YY"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        onFocus={(e) => (e.target.type = "date")}
                        onBlur={(e) => {
                          if (!e.target.value) e.target.type = "text";
                        }}
                        className="w-full bg-white border border-slate-200/90 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 pr-9 cursor-pointer shadow-2xs"
                      />
                      <Calendar className="absolute right-3 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-900 mb-1.5">
                      End Date
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        placeholder="DD/MM/YY"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        onFocus={(e) => (e.target.type = "date")}
                        onBlur={(e) => {
                          if (!e.target.value) e.target.type = "text";
                        }}
                        className="w-full bg-white border border-slate-200/90 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 pr-9 cursor-pointer shadow-2xs"
                      />
                      <Calendar className="absolute right-3 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setShowFilter(false)}
                  className="w-full py-3 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-md transition duration-200 active:scale-[0.99] cursor-pointer mt-1"
                >
                  Filter
                </button>
              </div>
            )}
          </div>

          {/* Sort Dropdown Popover */}
          <div className="relative" ref={sortRef}>
            <button
              onClick={() => {
                setShowSort(!showSort);
                setShowFilter(false);
              }}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition cursor-pointer shadow-2xs"
            >
              <span>Sort by</span>
              <ArrowUpDown className="w-4 h-4 text-slate-400" />
            </button>

            {showSort && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 p-2 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
                {sortOptions.map((option) => (
                  <button
                    key={option}
                    onClick={() => {
                      setSelectedSort(option);
                      setShowSort(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      selectedSort === option
                        ? "bg-slate-100 text-slate-900 font-bold"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Box */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 transition shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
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

      {/* Main Data Table (Exact match for Screenshot #2 & #3) */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xs overflow-hidden">
        <TableFrame>
          <WideOnly>
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead>
              <tr className="border-b border-slate-100 bg-[#f8fafc] text-slate-800 text-sm font-bold">
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Training Title</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">File Size</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Description</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400 font-medium text-sm">
                    Loading training materials…
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-sm font-semibold text-rose-600">
                    {error}
                  </td>
                </tr>
              ) : filteredMaterials.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400 font-medium text-sm">
                    No training materials found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredMaterials.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/60 transition-colors duration-150"
                  >
                    {/* Training Title with Thumbnail */}
                    <td className="py-2.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-5 rounded overflow-hidden relative shrink-0 bg-slate-100">
                          {item.thumbnail?.url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={fileUrl(item.thumbnail.thumbnailUrl || item.thumbnail.url)}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <span className="font-normal text-slate-800 text-sm">
                          {localText(item.title)}
                        </span>
                      </div>
                    </td>

                    {/* File Size */}
                    <td className="py-2.5 px-6 text-slate-800 font-normal text-sm tabular-nums">
                      {formatBytes(item.fileSize)}
                    </td>

                    {/* Description */}
                    <td className="py-2.5 px-6 text-slate-700 font-normal text-sm max-w-md truncate">
                      {localText(item.description)}
                    </td>

                    {/* Actions (Delete, Edit, Copy Link) */}
                    <td className="py-2.5 px-6">
                      <div className="flex items-center justify-end gap-2.5">
                        <button
                          onClick={() => setDeleteTarget(item)}
                          className="p-0.5 text-rose-500 hover:text-rose-700 rounded transition cursor-pointer"
                          title="Delete Training Material"
                        >
                          <Trash2 className="w-4 h-4 stroke-[1.75]" />
                        </button>

                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-0.5 text-slate-500 hover:text-slate-900 rounded transition cursor-pointer"
                          title="Edit Training Material"
                        >
                          <Edit3 className="w-4 h-4 stroke-[1.75]" />
                        </button>

                        <button
                          onClick={() => handleCopyLink(item)}
                          className="p-0.5 text-slate-500 hover:text-slate-900 rounded transition cursor-pointer"
                          title="Copy Link"
                        >
                          <Link2 className="w-4 h-4 stroke-[1.75]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table></WideOnly>

          <RecordList empty="No training material yet.">
            {!loading &&
              !error &&
              filteredMaterials.map((item) => (
                <RecordRow
                  key={item._id}
                  thumbnail={item.thumbnail}
                  title={localText(item.title)}
                  value={formatBytes(item.fileSize)}
                  meta={[localText(item.description) || null]}
                  actions={
                    <>
                      <button
                        onClick={() => setDeleteTarget(item)}
                        title="Delete material"
                        className={`${RECORD_ACTION} text-rose-400 hover:bg-rose-50 hover:text-rose-600`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(item)}
                        title="Edit material"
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

      {/* ======================================================================= */}
      {/* ADD NEW TRAINING MATERIALS MODAL (Exact match for Screenshot #1) */}
      {/* ======================================================================= */}
      <SlideOver
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Training Materials"
      >
        <div className="space-y-5 pt-2">
            {/* Inner White Container Form */}
            <form onSubmit={handleSaveAdd}>
              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/60 shadow-2xs space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Title
                  </label>
                  <input
                    type="text"
                    placeholder="Enter Media Title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter Description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition resize-none"
                  />
                </div>

                {/* Upload Material Dropzone */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Upload Material
                  </label>
                  <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50/20 flex flex-col items-center justify-center gap-2 hover:bg-slate-50 transition cursor-pointer">
                    <Folder className="w-8 h-8 text-slate-400 stroke-[1.5]" />
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      Drop photos here or click to browse
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 font-normal">
                      Drop photos, video & drone footage here.
                    </p>
                    <button
                      type="button"
                      className="mt-1 px-5 py-2.5 bg-[#1e293b] hover:bg-[#0f172a] text-white text-xs font-semibold rounded-xl transition cursor-pointer"
                    >
                      Choose Files
                    </button>
                  </div>
                </div>

                {/* Upload Video (if any) Container Box */}
                <div className="bg-[#f8fafc] border border-slate-200/60 rounded-2xl p-4 space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Upload Video (if any)
                  </h3>
                  <p className="text-xs text-slate-400 font-normal">
                    Upload video(s) of the listing
                  </p>

                  <div className="pt-2">
                    <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                      Paste video embedded link
                    </label>
                    <input
                      type="text"
                      placeholder="Paste link"
                      value={formData.videoLink}
                      onChange={(e) => setFormData({ ...formData, videoLink: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Bottom Action Button */}
              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  className="px-6 py-3 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition duration-200 flex items-center gap-2 cursor-pointer active:scale-[0.99]"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Add New Training Materials</span>
                </button>
              </div>
            </form>
        </div>
      </SlideOver>

      {/* ======================================================================= */}
      {/* EDIT TRAINING MATERIAL MODAL (Exact match for Screenshot #4) */}
      {/* ======================================================================= */}
      <SlideOver
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Training Material"
      >
        <div className="space-y-5 pt-2">
            {/* Form */}
            <form onSubmit={handleSaveEdit}>
              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/60 shadow-2xs space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Title
                  </label>
                  <input
                    type="text"
                    placeholder="Enter Media Title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter Description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition resize-none"
                  />
                </div>

                {/* Upload Material */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Upload Material
                  </label>
                  <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50/20 flex flex-col items-center justify-center gap-2 hover:bg-slate-50 transition cursor-pointer">
                    <Folder className="w-8 h-8 text-slate-400 stroke-[1.5]" />
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      Drop assets here or click to browse
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 font-normal">
                      Drop photos, video & drone footage here.
                    </p>
                    <button
                      type="button"
                      className="mt-1 px-5 py-2.5 bg-[#1e293b] hover:bg-[#0f172a] text-white text-xs font-semibold rounded-xl transition cursor-pointer"
                    >
                      Choose Files
                    </button>
                  </div>
                </div>
              </div>

              {/* Save Changes Button */}
              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  className="px-6 py-3 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition duration-200 flex items-center gap-2 cursor-pointer active:scale-[0.99]"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
        </div>
      </SlideOver>

      {/* CONFIRMATION & SUCCESS POPUP MODALS (Project Standard) */}
      <ConfirmationModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Training Material?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
      />

      <SuccessModal
        open={successModalData.open}
        onClose={() => setSuccessModalData({ ...successModalData, open: false })}
        title={successModalData.title}
        message={successModalData.message}
        buttonText="Okay"
      />
    </div>
  );
}
