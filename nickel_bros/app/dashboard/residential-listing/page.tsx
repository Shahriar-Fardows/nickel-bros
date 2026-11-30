"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  Calendar,
  ChevronDown,
  Edit3,
  MoreVertical,
  Plus,
  Printer,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { ConfirmationModal, ModalSubject, SuccessModal } from "@/components/ui/ModalPopup";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";
import { api, ApiError, fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { House, text as localText, formatMoney } from "@/lib/types";

export default function ResidentialListingPage() {
  const {
    items: listings,
    loading,
    error,
    reload,
  } = useCollection<House>("/houses", { limit: 200, sort: "-createdAt" });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"Published" | "Sold" | "Draft" | "Archived">("Published");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSort, setSelectedSort] = useState("Newest");

  // Filter Popover States (Matching requested screenshot)
  const [selectedRegionFilter, setSelectedRegionFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Action Menu state
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Modals state
  const [deleteTarget, setDeleteTarget] = useState<House | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [deletedListingName, setDeletedListingName] = useState("");

  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close popovers on click outside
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

  // Filter listings by Tab, Search, Region & Dates
  const filteredListings = listings
    .filter((item) => {
      // "Sold" is a house state; the other three are publication states.
      if (activeTab === "Published")
        return item.status === "published" && item.houseStatus !== "sold";
      if (activeTab === "Sold") return item.houseStatus === "sold";
      if (activeTab === "Draft") return item.status === "draft";
      if (activeTab === "Archived") return item.status === "archived";
      return true;
    })
    .filter((item) => {
      if (selectedRegionFilter !== "All" && item.region !== selectedRegionFilter)
        return false;
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        localText(item.title).toLowerCase().includes(term) ||
        (item.region ?? "").toLowerCase().includes(term) ||
        String(item.price ?? "").includes(term)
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
      if (selectedSort === "Cheapest") return (a.price ?? 0) - (b.price ?? 0);
      if (selectedSort === "Most expensive") return (b.price ?? 0) - (a.price ?? 0);
      return 0;
    });

  // Calculate count for each status
  const publishedCount = listings.filter(
    (l) => l.status === "published" && l.houseStatus !== "sold"
  ).length;
  const soldCount = listings.filter((l) => l.houseStatus === "sold").length;
  const draftCount = listings.filter((l) => l.status === "draft").length;
  const archivedCount = listings.filter((l) => l.status === "archived").length;

  // Checkbox handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredListings.map((l) => l._id));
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
    filteredListings.length > 0 && selectedIds.length === filteredListings.length;

  // Delete Action
  const handleDeleteClick = (listing: House) => {
    setDeleteTarget(listing);
    setOpenMenuId(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletedListingName(localText(deleteTarget.title));
    try {
      await api.delete(`/houses/${deleteTarget._id}`);
      setDeleteTarget(null);
      setShowDeleteSuccess(true);
      reload();
    } catch (err) {
      setDeleteTarget(null);
      setSaveError(
        err instanceof ApiError ? err.message : "Could not delete the listing."
      );
    }
  };

  const handleApplyFilter = () => {
    setShowFilter(false);
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Residential Listing
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Create, edit, publish, and archive property listings.
          </p>
        </div>

        <Link
          href="/dashboard/residential-listing/add-listing"
          className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-sm transition duration-200 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Add Listing</span>
        </Link>
      </div>

      {/* Tabs & Controls Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pt-2">
        {/* Status Tabs */}
        <div className="inline-flex items-center bg-slate-100/90 p-1.5 rounded-2xl gap-1 overflow-x-auto border border-slate-200/60 max-w-full">
          <button
            onClick={() => setActiveTab("Published")}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap cursor-pointer ${
              activeTab === "Published"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Published <span className="ml-1 text-[11px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">{publishedCount}</span>
          </button>

          <button
            onClick={() => setActiveTab("Sold")}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap cursor-pointer ${
              activeTab === "Sold"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Sold <span className="ml-1 text-[11px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">{soldCount}</span>
          </button>

          <button
            onClick={() => setActiveTab("Draft")}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap cursor-pointer ${
              activeTab === "Draft"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Draft <span className="ml-1 text-[11px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">{draftCount}</span>
          </button>

          <button
            onClick={() => setActiveTab("Archived")}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap cursor-pointer ${
              activeTab === "Archived"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Archived <span className="ml-1 text-[11px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">{archivedCount}</span>
          </button>
        </div>

        {/* Controls: Filter, Sort & Search */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Dropdown Popover (Exact match to requested UI) */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setShowFilter(!showFilter);
                setShowSort(false);
              }}
              className="px-3.5 py-2.5 bg-white border border-slate-200 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50 transition flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <span>Filter by</span>
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {showFilter && (
              <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-[340px] bg-white rounded-2xl shadow-xl border border-slate-200/90 p-5 z-50 space-y-4 animate-in fade-in zoom-in-95 duration-100">
                {/* Region Select Field */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Region
                  </label>
                  <div className="relative">
                    <select
                      value={selectedRegionFilter}
                      onChange={(e) => setSelectedRegionFilter(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-400 appearance-none focus:outline-none focus:border-slate-400 cursor-pointer pr-10"
                    >
                      <option value="All">All</option>
                      <option value="British Columbia">British Columbia</option>
                      <option value="Vancouver Island">Vancouver Island</option>
                      <option value="North Island">North Island</option>
                      <option value="Washington">Washington</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Date Filter Row (Start Date & End Date) */}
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

                {/* Filter Action Button */}
                <button
                  onClick={handleApplyFilter}
                  className="w-full py-3 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-md transition duration-200 active:scale-[0.99] cursor-pointer mt-1"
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
              className="px-3.5 py-2.5 bg-white border border-slate-200 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50 transition flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <span>Sort by</span>
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {showSort && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-200/90 p-2 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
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
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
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
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 shadow-sm transition"
            />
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

      {/* Main Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <TableFrame>
          <WideOnly>
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-700 text-sm font-bold">
                <th className="py-4 px-5 w-12 text-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400 cursor-pointer accent-[#fca311]"
                  />
                </th>
                <th className="py-4 px-4 font-bold text-slate-900 text-sm">Listing Name</th>
                <th className="py-4 px-4 font-bold text-slate-900 text-sm">Price</th>
                <th className="py-4 px-4 font-bold text-slate-900 text-sm">Square Feet</th>
                <th className="py-4 px-4 font-bold text-slate-900 text-sm">Region</th>
                <th className="py-4 px-4 font-bold text-slate-900 text-sm">Banner Tag</th>
                <th className="py-4 px-5 text-right font-bold text-slate-900 text-sm">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-medium text-sm">
                    Loading listings…
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm font-semibold text-rose-600">
                    {error}
                  </td>
                </tr>
              ) : filteredListings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-medium text-sm">
                    No residential listings found.
                  </td>
                </tr>
              ) : (
                filteredListings.map((item) => {
                  const isChecked = selectedIds.includes(item._id);
                  const isMenuOpen = openMenuId === item._id;

                  return (
                    <tr
                      key={item._id}
                      className={`hover:bg-slate-50/70 transition-colors duration-150 ${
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

                      {/* Listing Name & Thumbnail */}
                      <td className="py-4 px-4">
                        <Link
                          href={`/dashboard/residential-listing/${item._id}`}
                          className="flex items-center gap-3 group"
                        >
                          <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-slate-100">
                            {item.thumbnail?.url ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={fileUrl(item.thumbnail.thumbnailUrl || item.thumbnail.url)}
                                alt=""
                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                              />
                            ) : null}
                          </div>
                          <span className="font-semibold text-slate-800 group-hover:text-amber-600 transition-colors text-sm">
                            {localText(item.title)}
                          </span>
                        </Link>
                      </td>

                      {/* Price */}
                      <td className="py-4 px-4 font-semibold text-slate-900 text-sm">
                        {formatMoney(item.price, item.currency)}
                      </td>

                      {/* Square Feet */}
                      <td className="py-4 px-4 text-slate-700 font-medium text-sm">
                        {item.squareFeet ? `${item.squareFeet.toLocaleString()} sq.ft` : "—"}
                      </td>

                      {/* Region */}
                      <td className="py-4 px-4 text-slate-700 font-medium text-sm">
                        {item.region || "—"}
                      </td>

                      {/* Banner Tag */}
                      <td className="py-4 px-4">
                        <span className="text-sm font-normal text-slate-800">
                          {typeof item.bannerTag === "object" && item.bannerTag
                            ? localText(item.bannerTag.title)
                            : "—"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-5 text-right relative">
                        <div className="flex items-center justify-end gap-1">
                          {/* Trash Button */}
                          <button
                            onClick={() => handleDeleteClick(item)}
                            className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete / Archive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          {/* Edit Button */}
                          <Link
                            href={`/dashboard/residential-listing/edit-listing/${item._id}`}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </Link>

                          {/* More Options Menu */}
                          <div className="relative" ref={isMenuOpen ? menuRef : null}>
                            <button
                              onClick={() =>
                                setOpenMenuId(isMenuOpen ? null : item._id)
                              }
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {isMenuOpen && (
                              <div className="absolute right-0 mt-1.5 w-44 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50 text-left animate-in fade-in zoom-in-95 duration-100 space-y-0.5">
                                <button
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    handleDeleteClick(item);
                                  }}
                                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 rounded-xl transition flex items-center text-left cursor-pointer"
                                >
                                  <span>Archived</span>
                                </button>

                                <Link
                                  href={`/dashboard/residential-listing/print/${item._id}?download=1`}
                                  onClick={() => setOpenMenuId(null)}
                                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 rounded-xl transition flex items-center text-left cursor-pointer"
                                >
                                  <span>Download PDF</span>
                                </Link>

                                <Link
                                  href={`/dashboard/residential-listing/print/${item._id}`}
                                  onClick={() => setOpenMenuId(null)}
                                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 rounded-xl transition flex items-center text-left cursor-pointer"
                                >
                                  <span>Print Listing</span>
                                </Link>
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

          <RecordList empty="No listings found.">
            {!loading &&
              !error &&
              filteredListings.map((item) => (
                <RecordRow
                  key={item._id}
                  href={`/dashboard/residential-listing/${item._id}`}
                  thumbnail={item.thumbnail}
                  title={localText(item.title)}
                  value={formatMoney(item.price, item.currency)}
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
                    item.squareFeet
                      ? `${item.squareFeet.toLocaleString()} sq.ft`
                      : null,
                    item.region || null,
                    typeof item.bannerTag === "object" && item.bannerTag
                      ? localText(item.bannerTag.title)
                      : null,
                  ]}
                  actions={
                    <>
                      <button
                        onClick={() => handleDeleteClick(item)}
                        title="Delete listing"
                        className={`${RECORD_ACTION} text-rose-400 hover:bg-rose-50 hover:text-rose-600`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <Link
                        href={`/dashboard/residential-listing/edit-listing/${item._id}`}
                        title="Edit listing"
                        className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </Link>
                      <Link
                        href={`/dashboard/residential-listing/print/${item._id}`}
                        title="Print listing"
                        className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                      >
                        <Printer className="h-4 w-4" />
                      </Link>
                    </>
                  }
                />
              ))}
          </RecordList>
        </TableFrame>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Listing?"
        message={
          <>
            You are about to delete{" "}
            <ModalSubject>{localText(deleteTarget?.title)}</ModalSubject>. This
            action cannot be undone.
          </>
        }
        confirmText="Delete Listing"
      />

      <SuccessModal
        open={showDeleteSuccess}
        onClose={() => setShowDeleteSuccess(false)}
        title="Listing Deleted Successfully!"
        message={
          <>
            You have successfully deleted{" "}
            <ModalSubject>{deletedListingName}</ModalSubject>.
          </>
        }
        buttonText="Okay"
      />
    </div>
  );
}
