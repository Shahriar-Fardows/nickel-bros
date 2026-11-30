"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Plus,
  SlidersHorizontal,
  ArrowUpDown,
  Search,
  Trash2,
  Edit3,
  MoreHorizontal,
  ChevronDown,
  Calendar,
} from "lucide-react";
import { ConfirmationModal, ModalSubject, SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError, fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { Project, text as localText } from "@/lib/types";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";
import PortfolioSheetFlow, {
  PortfolioSheetRequest,
} from "@/components/portfolio/PortfolioSheetFlow";

export default function IndustrialPortfolioPage() {
  const {
    items,
    loading,
    error,
    reload,
  } = useCollection<Project>("/projects", { limit: 200, sort: "-createdAt" });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"All Projects" | "Archived" | "Drafts">("All Projects");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSort, setSelectedSort] = useState("Newest");
  const [selectedRegionFilter, setSelectedRegionFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Menu and Modals state
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [deletedTitle, setDeletedTitle] = useState("");

  // Archive Target State
  const [archiveTarget, setArchiveTarget] = useState<Project | null>(null);
  const [showArchiveSuccess, setShowArchiveSuccess] = useState(false);

  // "Download Project" flow, shared with the portfolio detail page.
  const [sheetRequest, setSheetRequest] = useState<PortfolioSheetRequest | null>(
    null
  );

  const availableProjectImages = [
    "https://images.unsplash.com/photo-1590496793929-36417d3117de?w=800&q=80",
    "https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=600&q=80",
    "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&q=80",
    "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&q=80",
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&q=80",
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&q=80",
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&q=80",
    "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&q=80",
    "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=600&q=80",
  ];

  const buildSheetRequest = (
    item: Project,
    mode: "select" | "preview" | "direct"
  ): PortfolioSheetRequest => ({
    mode,
    availableImages: availableProjectImages,
    data: {
      id: item._id,
      title: localText(item.title),
      subtext: localText(item.excerpt) || localText(item.body),
      client: item.client ?? "",
      industry: item.sector ?? "",
      projectDates: item.year ? String(item.year) : "",
      publishedBy: item.location ?? "",
      // Full-size photos from the picker list — `item.image` is only a 200px
      // row thumbnail and would print blurry (and match no picker tile).
      images: availableProjectImages.slice(0, 5),
    },
  });

  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setShowFilter(false);
      }
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setShowSort(false);
      }
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggleFeatured = async (project: Project) => {
    setSaveError(null);
    try {
      await api.patch(`/projects/${project._id}`, {
        isFeatured: !project.isFeatured,
      });
      reload();
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not update the project."
      );
    }
  };

  const filteredItems = items
    .filter((item) => {
      if (activeTab === "All Projects") return item.status === "published";
      if (activeTab === "Archived") return item.status === "archived";
      if (activeTab === "Drafts") return item.status === "draft";
      return true;
    })
    .filter((item) => {
      if (selectedRegionFilter !== "All" && item.client !== selectedRegionFilter)
        return false;
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        localText(item.title).toLowerCase().includes(term) ||
        localText(item.excerpt).toLowerCase().includes(term) ||
        (item.client ?? "").toLowerCase().includes(term) ||
        (item.sector ?? "").toLowerCase().includes(term)
      );
    })
    .sort((a, b) => {
      if (selectedSort === "A to Z")
        return localText(a.title).localeCompare(localText(b.title));
      if (selectedSort === "Z to A")
        return localText(b.title).localeCompare(localText(a.title));
      if (selectedSort === "Featured")
        return Number(b.isFeatured) - Number(a.isFeatured);
      return 0;
    });

  const allProjectsCount = items.filter((i) => i.status === "published").length;
  const archivedCount = items.filter((i) => i.status === "archived").length;
  const draftsCount = items.filter((i) => i.status === "draft").length;

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredItems.map((i) => i._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const isAllSelected =
    filteredItems.length > 0 && selectedIds.length === filteredItems.length;

  const handleDeleteClick = (item: Project) => {
    setDeleteTarget(item);
    setOpenMenuId(null);
  };

  const handleArchiveClick = (item: Project) => {
    setArchiveTarget(item);
    setOpenMenuId(null);
  };

  const handleDownloadPdfClick = (item: Project) => {
    setOpenMenuId(null);
    setSheetRequest(buildSheetRequest(item, "select"));
  };

  const handlePrintClick = (item: Project) => {
    setOpenMenuId(null);
    setSheetRequest(buildSheetRequest(item, "preview"));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletedTitle(localText(deleteTarget.title));
    try {
      await api.delete(`/projects/${deleteTarget._id}`);
      setDeleteTarget(null);
      setShowDeleteSuccess(true);
      reload();
    } catch (err) {
      setDeleteTarget(null);
      setSaveError(
        err instanceof ApiError ? err.message : "Could not delete the project."
      );
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    try {
      await api.patch(`/projects/${archiveTarget._id}`, { status: "archived" });
      setArchiveTarget(null);
      setShowArchiveSuccess(true);
      reload();
    } catch (err) {
      setArchiveTarget(null);
      setSaveError(
        err instanceof ApiError ? err.message : "Could not archive the project."
      );
    }
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight">
            Industrial Portfolio
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-normal mt-1">
            Create and manage all industrial portfolio below
          </p>
        </div>

        <Link
          href="/dashboard/industrial-portfolio/add-project"
          className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-xs transition duration-200 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Add New Project</span>
        </Link>
      </div>

      {/* Tabs & Controls Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pt-1">
        {/* Status Tabs */}
        <div className="inline-flex items-center bg-[#f1f5f9]/80 p-1.5 rounded-2xl gap-1 overflow-x-auto border border-slate-200/40 max-w-full">
          <button
            onClick={() => setActiveTab("All Projects")}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "All Projects"
                ? "bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/40"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>All Projects</span>
            <span className="text-[11px] font-bold text-slate-700 bg-[#f1f5f9] px-2 py-0.5 rounded-full">
              {allProjectsCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("Archived")}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "Archived"
                ? "bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/40"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>Archived</span>
            <span className="text-[11px] font-bold text-slate-500 bg-[#f1f5f9] px-2 py-0.5 rounded-full">
              {archivedCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("Drafts")}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "Drafts"
                ? "bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/40"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>Drafts</span>
            <span className="text-[11px] font-bold text-slate-500 bg-[#f1f5f9] px-2 py-0.5 rounded-full">
              {draftsCount}
            </span>
          </button>
        </div>

        {/* Controls: Filter, Sort & Search */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Popover */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setShowFilter(!showFilter);
                setShowSort(false);
              }}
              className="px-4 py-2.5 bg-white border border-slate-200/80 text-slate-600 font-medium text-xs rounded-xl hover:bg-slate-50 transition flex items-center gap-2 cursor-pointer shadow-2xs"
            >
              <span>Filter by</span>
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {showFilter && (
              <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-[340px] bg-white rounded-2xl shadow-xl border border-slate-200/90 p-5 z-50 space-y-4 animate-in fade-in zoom-in-95 duration-100">
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Region
                  </label>
                  <div className="relative">
                    <select
                      value={selectedRegionFilter}
                      onChange={(e) => setSelectedRegionFilter(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-500 appearance-none focus:outline-none focus:border-slate-400 cursor-pointer pr-10"
                    >
                      <option value="All">All</option>
                      <option value="Sandvik Group">Sandvik Group</option>
                      <option value="Vancouver Port">Vancouver Port</option>
                      <option value="Delta Industrial">Delta Industrial</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-900 mb-1.5">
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
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 placeholder-slate-300 focus:outline-none focus:border-slate-400 pr-9 cursor-pointer"
                      />
                      <Calendar className="absolute right-3 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-900 mb-1.5">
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
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 placeholder-slate-300 focus:outline-none focus:border-slate-400 pr-9 cursor-pointer"
                      />
                      <Calendar className="absolute right-3 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setShowFilter(false)}
                  className="w-full py-3 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-md transition duration-200 cursor-pointer mt-1"
                >
                  Filter
                </button>
              </div>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="relative" ref={sortRef}>
            <button
              onClick={() => {
                setShowSort(!showSort);
                setShowFilter(false);
              }}
              className="px-4 py-2.5 bg-white border border-slate-200/80 text-slate-600 font-medium text-xs rounded-xl hover:bg-slate-50 transition flex items-center gap-2 cursor-pointer shadow-2xs"
            >
              <span>Sort by</span>
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {showSort && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
                {[
                  "A to Z",
                  "Z to A",
                  "Featured",
                  "Oldest",
                  "Newest",
                  "Cheapest",
                  "Most expensive",
                ].map((sortOpt) => (
                  <button
                    key={sortOpt}
                    onClick={() => {
                      setSelectedSort(sortOpt);
                      setShowSort(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                      selectedSort === sortOpt
                        ? "bg-slate-100 text-slate-900 font-bold"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {sortOpt}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Box */}
          <div className="relative flex-1 sm:w-64 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200/80 text-xs font-medium text-slate-800 placeholder-slate-400 rounded-xl shadow-2xs focus:outline-none focus:border-slate-400 transition"
            />
          </div>
        </div>
      </div>

      {/* Main Data Table */}
      {saveError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {saveError}
        </p>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-2xs overflow-hidden">
        <TableFrame>
          <WideOnly>
          <table className="w-full text-left border-collapse min-w-[950px]">
            <thead>
              <tr className="border-b border-slate-100 bg-[#f8fafc] text-slate-800 text-xs font-bold">
                <th className="py-3.5 px-5 w-12 text-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400 cursor-pointer accent-[#fca311]"
                  />
                </th>
                <th className="py-4 px-4 font-bold text-slate-900 text-sm">Title</th>
                <th className="py-4 px-4 font-bold text-slate-900 text-sm">Subtext</th>
                <th className="py-4 px-4 font-bold text-slate-900 text-sm">Region</th>
                <th className="py-4 px-4 font-bold text-slate-900 text-sm">Portfolio feature</th>
                <th className="py-4 px-4 font-bold text-slate-900 text-sm">Sector</th>
                <th className="py-4 px-5 text-right font-bold text-slate-900 text-sm">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-medium text-sm">
                    Loading projects…
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm font-semibold text-rose-600">
                    {error}
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-medium text-sm">
                    No industrial portfolios found.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isChecked = selectedIds.includes(item._id);
                  const isMenuOpen = openMenuId === item._id;

                  return (
                    <tr
                      key={item._id}
                      className={`hover:bg-slate-50/50 transition-colors duration-150 ${
                        isChecked ? "bg-amber-50/20" : ""
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-4 px-5 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectOne(item._id)}
                          className="w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400 cursor-pointer accent-[#fca311]"
                        />
                      </td>

                      {/* Title & Image Thumbnail */}
                      <td className="py-4 px-4">
                        <Link
                          href={`/dashboard/industrial-portfolio/${item._id}`}
                          className="flex items-center gap-2.5 group cursor-pointer"
                        >
                          <div className="relative w-7 h-7 rounded overflow-hidden shrink-0 border border-slate-200 bg-slate-100">
                            {item.thumbnail?.url ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={fileUrl(item.thumbnail.thumbnailUrl || item.thumbnail.url)}
                                alt=""
                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-110"
                              />
                            ) : null}
                          </div>
                          <span className="font-semibold text-slate-800 group-hover:text-amber-600 transition-colors max-w-[220px] truncate text-sm">
                            {localText(item.title)}
                          </span>
                        </Link>
                      </td>

                      {/* Subtext */}
                      <td className="py-4 px-4 max-w-[340px] truncate text-sm">
                        <Link
                          href={`/dashboard/industrial-portfolio/${item._id}`}
                          className="text-slate-600 font-medium hover:text-slate-900 transition-colors block truncate cursor-pointer text-sm"
                        >
                          {localText(item.excerpt)}
                        </Link>
                      </td>

                      {/* Region */}
                      <td className="py-4 px-4 font-normal text-slate-700 text-sm">
                        <Link
                          href={`/dashboard/industrial-portfolio/${item._id}`}
                          className="hover:text-slate-900 transition-colors block cursor-pointer text-sm"
                        >
                          {item.client || "—"}
                        </Link>
                      </td>

                      {/* Portfolio Feature Toggle Pill */}
                      <td className="py-4 px-4">
                        <button
                          onClick={() => handleToggleFeatured(item)}
                          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border border-slate-200/80 bg-white text-slate-600 shadow-2xs hover:border-slate-300 transition cursor-pointer"
                        >
                          <span
                            className={`w-6 h-3.5 rounded-full flex items-center p-0.5 transition-all ${
                              item.isFeatured
                                ? "bg-[#10b981] justify-end"
                                : "bg-slate-300 justify-start"
                            }`}
                          >
                            <span className="w-2.5 h-2.5 rounded-full bg-white shadow-2xs"></span>
                          </span>
                          <span>Featured</span>
                        </button>
                      </td>

                      {/* Sector */}
                      <td className="py-4 px-4 font-semibold text-slate-700 text-sm">
                        <Link
                          href={`/dashboard/industrial-portfolio/${item._id}`}
                          className="hover:text-slate-900 transition-colors block cursor-pointer text-sm"
                        >
                          {item.sector || "—"}
                        </Link>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-5 text-right relative">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Trash Icon */}
                          <button
                            onClick={() => handleDeleteClick(item)}
                            className="p-1 text-rose-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4 stroke-[1.75]" />
                          </button>

                          {/* Edit Icon */}
                          <Link
                            href={`/dashboard/industrial-portfolio/edit-project/${item._id}`}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4 stroke-[1.75]" />
                          </Link>

                          {/* 3-Dots Popup Menu */}
                          <div className="relative" ref={isMenuOpen ? menuRef : null}>
                            <button
                              onClick={() =>
                                setOpenMenuId(isMenuOpen ? null : item._id)
                              }
                              className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
                            >
                              <MoreHorizontal className="w-4 h-4 stroke-[1.75]" />
                            </button>

                            {isMenuOpen && (
                              <div className="absolute right-0 mt-1.5 w-44 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50 text-left animate-in fade-in zoom-in-95 duration-100 space-y-0.5">
                                {/* Archived Action */}
                                <button
                                  onClick={() => handleArchiveClick(item)}
                                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 rounded-xl transition flex items-center text-left cursor-pointer"
                                >
                                  <span>Archived</span>
                                </button>

                                {/* Download PDF Action */}
                                <button
                                  onClick={() => handleDownloadPdfClick(item)}
                                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 rounded-xl transition flex items-center text-left cursor-pointer"
                                >
                                  <span>Download PDF</span>
                                </button>

                                {/* Print Listing Action */}
                                <button
                                  onClick={() => handlePrintClick(item)}
                                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 rounded-xl transition flex items-center text-left cursor-pointer"
                                >
                                  <span>Print Listing</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table></WideOnly>

          <RecordList empty="No industrial portfolios found.">
            {!loading &&
              !error &&
              filteredItems.map((item) => (
                <RecordRow
                  key={item._id}
                  href={`/dashboard/industrial-portfolio/${item._id}`}
                  thumbnail={item.thumbnail}
                  title={localText(item.title)}
                  value={item.sector || undefined}
                  select={
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item._id)}
                      onChange={() => handleSelectOne(item._id)}
                      aria-label={`Select ${localText(item.title)}`}
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#fca311]"
                    />
                  }
                  meta={[
                    item.client || null,
                    item.isFeatured ? "Featured" : null,
                  ]}
                  actions={
                    <>
                      <button
                        onClick={() => handleDeleteClick(item)}
                        title="Delete project"
                        className={`${RECORD_ACTION} text-rose-400 hover:bg-rose-50 hover:text-rose-600`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <Link
                        href={`/dashboard/industrial-portfolio/edit-project/${item._id}`}
                        title="Edit project"
                        className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </Link>
                    </>
                  }
                />
              ))}
          </RecordList>
        </TableFrame>
      </div>

      {/* Shared photo-picker -> sheet preview -> PDF flow */}
      <PortfolioSheetFlow
        request={sheetRequest}
        onClose={() => setSheetRequest(null)}
      />

      <ConfirmationModal
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        title="Archive Portfolio?"
        message={
          <>
            You are about to archive{" "}
            <ModalSubject>{localText(archiveTarget?.title)}</ModalSubject>. It
            comes off the live site until you publish it again.
          </>
        }
        confirmText="Archive Project"
      />

      <SuccessModal
        open={showArchiveSuccess}
        onClose={() => setShowArchiveSuccess(false)}
        title="Portfolio Archived Successfully!"
        message="This industrial portfolio has been moved to archived."
        buttonText="Okay"
      />

      <ConfirmationModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Portfolio?"
        message={
          <>
            You are about to delete{" "}
            <ModalSubject>{localText(deleteTarget?.title)}</ModalSubject>. This
            action cannot be undone.
          </>
        }
        confirmText="Delete Project"
      />

      <SuccessModal
        open={showDeleteSuccess}
        onClose={() => setShowDeleteSuccess(false)}
        title="Portfolio Deleted Successfully!"
        message={
          <>
            You have successfully deleted{" "}
            <ModalSubject>{deletedTitle}</ModalSubject>.
          </>
        }
        buttonText="Okay"
      />
    </div>
  );
}
