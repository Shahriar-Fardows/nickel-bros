"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  SlidersHorizontal,
  ArrowUpDown,
  Search,
  Printer,
  Download,
  Loader2,
  ChevronDown,
  Calendar,
  RotateCw,
} from "lucide-react";
import PortfolioSheetFlow, {
  PortfolioSheetRequest,
} from "@/components/portfolio/PortfolioSheetFlow";
import { downloadElementAsPdf, toFileSlug } from "@/lib/pdf";
import { api, ApiError, fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { FileRef, Project, text as localText } from "@/lib/types";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";

export default function DownloadPortfolioPage() {
  const {
    items,
    loading,
    error,
    reload,
  } = useCollection<Project>("/projects", { limit: 200, sort: "-createdAt" });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSort, setSelectedSort] = useState("Newest");
  const [selectedRegionFilter, setSelectedRegionFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Reader / Printable Fullscreen Modal State
  const [showReaderModal, setShowReaderModal] = useState(false);
  const [readerTitle, setReaderTitle] = useState("Print Portfolio");

  // Single-item "Download Project" flow, shared with the portfolio pages.
  const [sheetRequest, setSheetRequest] = useState<PortfolioSheetRequest | null>(
    null
  );

  // Bulk reader export
  const readerSheetRef = useRef<HTMLDivElement>(null);
  const [isExportingBulk, setIsExportingBulk] = useState(false);
  const [bulkExportFailed, setBulkExportFailed] = useState(false);

  /**
   * Photos the sheet picker can offer for a project: hero, thumbnail and the
   * whole gallery, de-duplicated and resolved to absolute upload URLs.
   */
  const projectImages = (item: Project): string[] => {
    const refs = [item.heroImage, item.thumbnail, ...(item.gallery ?? [])];
    const urls = refs
      .filter((ref): ref is FileRef => Boolean(ref?.url))
      .map((ref) => fileUrl(ref.url));
    return Array.from(new Set(urls));
  };

  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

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
      if (selectedSort === "Oldest") return a.createdAt.localeCompare(b.createdAt);
      if (selectedSort === "Newest") return b.createdAt.localeCompare(a.createdAt);
      if (selectedSort === "Cheapest" || selectedSort === "Most expensive")
        return 0;
      return 0;
    });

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

  const handleOpenBulkPrint = () => {
    setReaderTitle("Print Portfolio");
    setShowReaderModal(true);
  };

  const handleOpenBulkDownload = () => {
    setReaderTitle("Bulk Download PDF");
    setShowReaderModal(true);
  };

  const buildSheetRequest = (
    item: Project,
    mode: "select" | "preview" | "direct"
  ): PortfolioSheetRequest => {
    const images = projectImages(item);
    return {
      mode,
      availableImages: images,
      data: {
        id: item._id,
        title: localText(item.title),
        subtext: localText(item.excerpt) || localText(item.body),
        client: item.client ?? "",
        industry: item.sector ?? "",
        projectDates: item.year ? String(item.year) : "",
        publishedBy: item.location ?? "",
        images: images.slice(0, 5),
      },
    };
  };

  // "PDF" walks the full flow; "Print" jumps straight to the sheet.
  const handleSingleItemPdfClick = (item: Project) =>
    setSheetRequest(buildSheetRequest(item, "select"));

  const handleSingleItemPrintClick = (item: Project) =>
    setSheetRequest(buildSheetRequest(item, "preview"));

  const handleBulkExportPdf = async () => {
    if (!readerSheetRef.current) return;
    setBulkExportFailed(false);
    setIsExportingBulk(true);
    try {
      await downloadElementAsPdf(
        readerSheetRef.current,
        `nickel-bros-${toFileSlug(readerTitle)}.pdf`
      );
    } catch {
      setBulkExportFailed(true);
    } finally {
      setIsExportingBulk(false);
    }
  };

  const selectedItemsList = items.filter((item) => selectedIds.includes(item._id));

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight">
            Download Portfolio
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-normal mt-1">
            View and download Industrial Portfolio as PDF
          </p>
        </div>
      </div>

      {/* Toolbar Controls: Filter, Sort & Search */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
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
            <div className="absolute left-0 mt-2 w-[340px] bg-white rounded-2xl shadow-xl border border-slate-200/90 p-5 z-50 space-y-4 animate-in fade-in zoom-in-95 duration-100">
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
            <div className="absolute left-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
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

        {/* Search Input Box */}
        <div className="relative sm:w-64 w-full">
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

      {saveError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {saveError}
        </p>
      )}

      {/* Main Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-2xs overflow-hidden">
        {/* Bulk Action Bar (Matching Screenshot 3 when selected) */}
        {selectedIds.length > 0 && (
          <div className="bg-[#f8fafc] px-6 py-3.5 border-b border-slate-200/80 flex items-center justify-between animate-in fade-in duration-150">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={isAllSelected}
                onChange={handleSelectAll}
                className="w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400 cursor-pointer accent-[#fca311]"
              />
              <span className="text-sm font-bold text-slate-900">
                {selectedIds.length} Listing Selected
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Printing Portfolio Button (Gold) */}
              <button
                onClick={handleOpenBulkPrint}
                className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-xs transition cursor-pointer flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Printing Portfolio</span>
              </button>

              {/* Bulk Download PDF Button (Light Indigo) */}
              <button
                onClick={handleOpenBulkDownload}
                className="px-5 py-2.5 bg-[#eef2ff] hover:bg-indigo-100 text-indigo-700 font-semibold text-xs sm:text-sm rounded-xl border border-indigo-100/60 shadow-xs transition cursor-pointer flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Bulk Download PDF</span>
              </button>
            </div>
          </div>
        )}

        <TableFrame>
          <WideOnly>
          <table className="w-full text-left border-collapse min-w-[950px]">
            {/* Show Header Row when no items selected */}
            {selectedIds.length === 0 && (
              <thead>
                <tr className="border-b border-slate-100 bg-[#f8fafc] text-slate-800 text-sm font-bold">
                  <th className="py-4 px-5 w-12 text-center">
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
            )}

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
                      <td className="py-4 px-5 text-right font-semibold text-slate-700 text-sm">
                        <div className="flex items-center justify-end gap-3">
                          {/* Print Action */}
                          <button
                            onClick={() => handleSingleItemPrintClick(item)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5 text-slate-500" />
                            <span>Print</span>
                          </button>

                          <span className="text-slate-300">|</span>

                          {/* PDF Action */}
                          <button
                            onClick={() => handleSingleItemPdfClick(item)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                          >
                            <span>PDF</span>
                            <Download className="w-3.5 h-3.5 text-slate-500" />
                          </button>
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
                  meta={[item.client || null, item.isFeatured ? "Featured" : null]}
                  actions={
                    <>
                      <button
                        onClick={() => handleSingleItemPrintClick(item)}
                        title="Print sheet"
                        className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleSingleItemPdfClick(item)}
                        title="Download PDF"
                        className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </>
                  }
                />
              ))}
          </RecordList>
        </TableFrame>
      </div>

      {/* FULLSCREEN PRINT PORTFOLIO READER MODAL (Matching Screenshots 1 & 2) */}
      {showReaderModal && (
        <div className="fixed inset-0 z-50 bg-[#2b2b2b] flex flex-col animate-in fade-in duration-200">
          {/* Top Reader Navbar */}
          <div className="bg-[#1e1e1e] text-white px-6 py-2.5 flex items-center justify-between border-b border-slate-700/60 shadow-md">
            <div className="flex items-center gap-4">
              <span className="text-xs font-extrabold text-slate-200 tracking-wide uppercase">
                WHITE WHISPER
              </span>
            </div>

            {/* Pagination & Zoom Controls */}
            <div className="flex items-center gap-3 bg-[#2d2d2d] px-4 py-1.5 rounded-lg text-xs font-medium text-slate-300 border border-slate-700">
              <span className="font-bold text-white">1</span>
              <span className="text-slate-500">/</span>
              <span>{selectedIds.length > 0 ? selectedIds.length : filteredItems.length}</span>
              <span className="mx-2 text-slate-600">|</span>
              <button className="hover:text-white transition cursor-pointer font-bold text-sm">-</button>
              <span className="text-slate-200 font-bold">100%</span>
              <button className="hover:text-white transition cursor-pointer font-bold text-sm">+</button>
              <span className="mx-2 text-slate-600">|</span>
              <button className="hover:text-white transition cursor-pointer">
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Download, Print & Close Controls */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleBulkExportPdf}
                disabled={isExportingBulk}
                className="p-2 hover:bg-slate-700/80 rounded-lg text-slate-300 hover:text-white transition cursor-pointer disabled:cursor-wait disabled:text-slate-500"
                title="Download PDF"
              >
                {isExportingBulk ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
              </button>
              <button
                onClick={() => window.print()}
                className="p-2 hover:bg-slate-700/80 rounded-lg text-slate-300 hover:text-white transition cursor-pointer"
                title="Print"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowReaderModal(false)}
                className="px-4 py-1.5 bg-[#e2e8f0]/80 hover:bg-[#cbd5e1] text-[#334155] font-semibold text-xs rounded-xl transition cursor-pointer ml-2"
              >
                Cancel
              </button>
            </div>
          </div>

          {bulkExportFailed && (
            <p
              role="alert"
              className="mx-6 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
            >
              Could not build the PDF. Check that every photo has loaded, then
              try again.
            </p>
          )}

          {/* Reader Scrollable Workspace with Paper Sheets */}
          <div className="flex-1 p-6 sm:p-10 overflow-y-auto flex flex-col items-center justify-start custom-scrollbar space-y-8">
            <div
              ref={readerSheetRef}
              className="bg-white rounded-2xl p-6 sm:p-10 max-w-4xl w-full shadow-2xl space-y-6 relative border border-slate-100"
            >
              {/* Paper Sheet Top Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-xl font-extrabold text-slate-900">
                  {readerTitle}
                </h2>
                <button
                  onClick={() => setShowReaderModal(false)}
                  className="px-5 py-2 bg-[#e2e8f0]/70 hover:bg-[#cbd5e1] text-[#334155] font-semibold text-xs rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {/* Items List (Matching Screenshots 1 & 2) */}
              <div className="space-y-6">
                {(selectedItemsList.length > 0
                  ? selectedItemsList
                  : filteredItems
                ).map((item) => {
                  const cover = projectImages(item)[0];

                  return (
                    <div
                      key={item._id}
                      className="border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row gap-5 hover:bg-slate-50/50 transition"
                    >
                      {/* Left Thumbnail Photo */}
                      <div className="relative w-full sm:w-60 h-40 rounded-xl overflow-hidden shrink-0 border border-slate-200 bg-slate-100">
                        {cover ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={cover}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>

                      {/* Right Info Section */}
                      <div className="flex-1 space-y-1">
                        <h3 className="text-base font-extrabold text-slate-900">
                          {localText(item.title)}
                        </h3>
                        <div className="text-xs font-semibold text-slate-800">
                          Ref# :{" "}
                          <span className="text-slate-800 font-bold">
                            {item.slug}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed font-normal pt-1">
                          {localText(item.excerpt) || localText(item.body)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shared photo-picker -> sheet preview -> PDF flow */}
      <PortfolioSheetFlow
        request={sheetRequest}
        onClose={() => setSheetRequest(null)}
      />
    </div>
  );
}
