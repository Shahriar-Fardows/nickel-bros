"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Edit3,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  X,
  Calendar,
  Save,
  Download,
  ChevronDown,
} from "lucide-react";
import SlideOver from "@/components/ui/SlideOver";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { DeliveryZone, formatMoney } from "@/lib/types";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";

export default function RegionManagementPage() {
  const {
    items: regions,
    loading,
    error,
    reload,
  } = useCollection<DeliveryZone>("/calculator/admin/zones", {
    limit: 200,
    sort: "-createdAt",
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Popover States
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [selectedSort, setSelectedSort] = useState<string>("Newest");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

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

  // Drawer / Slide-Over States
  const [showDrawer, setShowDrawer] = useState(false);
  const [showBulkExportDrawer, setShowBulkExportDrawer] = useState(false);
  const [editingRegionId, setEditingRegionId] = useState<string | null>(null);

  // Drawer Form State
  const [regionName, setRegionName] = useState("");
  const [deliveryPrice, setDeliveryPrice] = useState<string>("");
  const [nameError, setNameError] = useState(false);

  // Bulk Export State
  const [exportStartDate, setExportStartDate] = useState("");
  const [exportEndDate, setExportEndDate] = useState("");
  const [exportRegion, setExportRegion] = useState("All Regions");

  // Modal States
  const [deleteTarget, setDeleteTarget] = useState<DeliveryZone | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [showExportSuccess, setShowExportSuccess] = useState(false);
  const [showExportConfirm, setShowExportConfirm] = useState(false);

  // Calculate live tab counts
  const totalCount = regions.length;
  const activeCount = useMemo(() => regions.filter((r) => r.isActive).length, [regions]);
  const inactiveCount = useMemo(() => regions.filter((r) => !r.isActive).length, [regions]);

  // Toggle region status directly from table row switch
  const handleToggleStatus = async (zone: DeliveryZone) => {
    setSaveError(null);
    try {
      await api.patch(`/calculator/admin/zones/${zone._id}`, {
        isActive: !zone.isActive,
      });
      reload();
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not update the region."
      );
    }
  };

  // Open Add Drawer (Image 2)
  const handleOpenAddDrawer = () => {
    setEditingRegionId(null);
    setRegionName("");
    setDeliveryPrice("");
    setNameError(false);
    setShowDrawer(true);
  };

  // Open Edit Drawer (Image 1)
  const handleOpenEditDrawer = (region: DeliveryZone) => {
    setEditingRegionId(region._id);
    setRegionName(region.name);
    setDeliveryPrice(String(region.baseFee ?? ""));
    setNameError(false);
    setSaveError(null);
    setShowDrawer(true);
  };

  // Save Region (Create or Edit)
  const handleSaveRegion = async () => {
    if (!regionName.trim()) {
      setNameError(true);
      document.getElementById("region-input")?.focus();
      return;
    }
    if (saving) return;

    const name = regionName.trim();
    const payload = {
      name,
      baseFee: parseFloat(deliveryPrice) || 0,
      // DeliveryZone.code is required and unique; the form only asks for a
      // name, so derive a stable slug from it.
      code: name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
    };

    setSaving(true);
    setSaveError(null);
    try {
      if (editingRegionId) {
        await api.patch(`/calculator/admin/zones/${editingRegionId}`, payload);
      } else {
        await api.post("/calculator/admin/zones", payload);
      }
      setShowDrawer(false);
      reload();
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the region."
      );
    } finally {
      setSaving(false);
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/calculator/admin/zones/${deleteTarget._id}`);
      setDeleteTarget(null);
      setShowDeleteSuccess(true);
      reload();
    } catch (err) {
      setDeleteTarget(null);
      setSaveError(
        err instanceof ApiError ? err.message : "Could not delete the region."
      );
    }
  };

  // Handle Bulk Export Action
  const handleStartBulkExport = () => {
    setShowBulkExportDrawer(false);
    setShowExportConfirm(true);
  };

  const handleConfirmBulkExport = () => {
    setShowExportConfirm(false);
    setShowExportSuccess(true);
  };

  // Filter & Sort regions
  const filteredRegions = useMemo(() => {
    return regions
      .filter((region) => {
        // Tab filtering
        if (activeTab === "ACTIVE" && !region.isActive) return false;
        if (activeTab === "INACTIVE" && region.isActive) return false;

        // Search filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesName = region.name.toLowerCase().includes(q);
          const matchesPrice = String(region.baseFee ?? "").includes(q);
          if (!matchesName && !matchesPrice) return false;
        }

        // Date range filter
        if (startDate && region.createdAt && region.createdAt < startDate) return false;
        if (endDate && region.createdAt && region.createdAt > endDate) return false;

        return true;
      })
      .sort((a, b) => {
        if (selectedSort === "A to Z") return a.name.localeCompare(b.name);
        if (selectedSort === "Z to A") return b.name.localeCompare(a.name);
        if (selectedSort === "Oldest") return a.createdAt.localeCompare(b.createdAt);
        if (selectedSort === "Newest") return b.createdAt.localeCompare(a.createdAt);
        if (selectedSort === "Cheapest") return (a.baseFee ?? 0) - (b.baseFee ?? 0);
        if (selectedSort === "Most expensive") return (b.baseFee ?? 0) - (a.baseFee ?? 0);
        return 0;
      });
  }, [regions, activeTab, searchQuery, selectedSort, startDate, endDate]);

  const handleApplyFilter = () => {
    setShowFilter(false);
  };

  const sortOptions = [
    "A to Z",
    "Z to A",
    "Oldest",
    "Newest",
    "Cheapest",
    "Most expensive",
  ];

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Region Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-normal mt-1">
            Add and manage regions and their prices and configurations here
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setShowBulkExportDrawer(true)}
            className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm rounded-xl transition duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Bulk Export</span>
          </button>

          <button
            onClick={handleOpenAddDrawer}
            className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>New Region</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search / Sort Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left Side: Filter Tabs Pills */}
        <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1 lg:pb-0">
          <div className="flex items-center bg-slate-100/80 p-1 rounded-xl gap-1">
            {/* All Regions Tab */}
            <button
              onClick={() => setActiveTab("ALL")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "ALL"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
              }`}
            >
              <span>All Regions</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === "ALL"
                    ? "bg-slate-100 text-slate-700"
                    : "bg-slate-200/60 text-slate-600"
                }`}
              >
                {totalCount}
              </span>
            </button>

            {/* Active Tab */}
            <button
              onClick={() => setActiveTab("ACTIVE")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "ACTIVE"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
              }`}
            >
              <span>Active</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === "ACTIVE"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-200/60 text-slate-600"
                }`}
              >
                {activeCount}
              </span>
            </button>

            {/* Inactive Tab */}
            <button
              onClick={() => setActiveTab("INACTIVE")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "INACTIVE"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
              }`}
            >
              <span>Inactive</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === "INACTIVE"
                    ? "bg-slate-200 text-slate-800"
                    : "bg-slate-200/60 text-slate-600"
                }`}
              >
                {inactiveCount}
              </span>
            </button>
          </div>
        </div>

        {/* Right Side: Filter by, Sort by, and Search Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 flex-wrap sm:flex-nowrap">
          {/* Filter Popover Dropdown (Start Date & End Date) */}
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
                {/* Date Inputs Row */}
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

      {/* Main Regions Data Table */}
      {saveError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {saveError}
        </p>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <TableFrame>
          <WideOnly>
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-100 bg-[#f8fafc] text-slate-800 text-sm font-bold">
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Region Name</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Zone</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Delivery Price</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Status</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400 font-medium text-sm">
                    Loading regions…
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm font-semibold text-rose-600">
                    {error}
                  </td>
                </tr>
              ) : filteredRegions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400 font-medium text-sm">
                    No regions found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredRegions.map((region) => (
                  <tr
                    key={region._id}
                    className="hover:bg-slate-50/60 transition-colors duration-150"
                  >
                    {/* Region Name Link */}
                    <td className="py-2.5 px-6 text-slate-800 font-normal text-sm">
                      <Link
                        href={`/dashboard/region-management/${region._id}`}
                        className="hover:text-[#fca311] transition-colors"
                      >
                        {region.name}
                      </Link>
                    </td>

                    {/* Zone code */}
                    <td className="py-2.5 px-6 text-slate-800 font-normal text-sm">
                      {region.code || region.country || "—"}
                    </td>

                    {/* Delivery Price */}
                    <td className="py-2.5 px-6 text-slate-800 font-normal text-sm tabular-nums">
                      {region.baseFee ?? 0}
                    </td>

                    {/* Status Toggle Switch */}
                    <td className="py-2.5 px-6">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(region)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 ${
                          region.isActive ? "bg-[#10B981]" : "bg-slate-200"
                        }`}
                        role="switch"
                        aria-checked={region.isActive}
                        title={region.isActive ? "Active (Click to deactivate)" : "Inactive (Click to activate)"}
                      >
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                            region.isActive ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </td>

                    {/* Action Buttons */}
                    <td className="py-2.5 px-6">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setDeleteTarget(region)}
                          className="p-0.5 text-rose-500 hover:text-rose-700 rounded transition-colors cursor-pointer"
                          title="Delete Region"
                        >
                          <Trash2 className="w-4 h-4 stroke-[1.75]" />
                        </button>

                        <button
                          onClick={() => handleOpenEditDrawer(region)}
                          className="p-0.5 text-slate-500 hover:text-slate-900 rounded transition-colors cursor-pointer"
                          title="Edit Region"
                        >
                          <Edit3 className="w-4 h-4 stroke-[1.75]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table></WideOnly>

          <RecordList empty="No regions yet.">
            {!loading &&
              !error &&
              filteredRegions.map((region) => (
                <RecordRow
                  key={region._id}
                  href={`/dashboard/region-management/${region._id}`}
                  title={region.name}
                  value={formatMoney(region.baseFee, region.currency)}
                  meta={[
                    region.code || region.country || null,
                    region.isActive ? "Active" : "Inactive",
                  ]}
                  actions={
                    <>
                      <button
                        onClick={() => setDeleteTarget(region)}
                        title="Delete region"
                        className={`${RECORD_ACTION} text-rose-400 hover:bg-rose-50 hover:text-rose-600`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEditDrawer(region)}
                        title="Edit region"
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

      {/* ADD NEW REGION / EDIT REGION DETAILS SLIDE-OVER (Images 1 & 2) */}
      <SlideOver
        open={showDrawer}
        onClose={() => setShowDrawer(false)}
        title={editingRegionId ? "Edit Region Details" : "Add a New Region"}
      >
        <div className="space-y-6 pt-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
            {/* Region Input */}
            <div>
              <label
                htmlFor="region-input"
                className="mb-2 block text-xs font-extrabold text-slate-900"
              >
                Region
              </label>
              <input
                id="region-input"
                type="text"
                placeholder="Enter Region"
                value={regionName}
                aria-invalid={nameError}
                onChange={(e) => {
                  setRegionName(e.target.value);
                  if (nameError) setNameError(false);
                }}
                className={`h-11 w-full rounded-xl border bg-white px-4 text-xs font-medium text-slate-800 placeholder:text-slate-300 transition-colors duration-150 focus:outline-none focus:ring-2 ${
                  nameError
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                    : "border-slate-200 focus:border-slate-400 focus:ring-slate-900/10"
                }`}
              />
              {nameError && (
                <p className="mt-1.5 text-[11px] font-medium text-rose-600">
                  Please enter a region name.
                </p>
              )}
            </div>

            {/* Delivery Price Input */}
            <div>
              <label
                htmlFor="price-input"
                className="mb-2 block text-xs font-extrabold text-slate-900"
              >
                Delivery Price
              </label>
              <input
                id="price-input"
                type="text"
                placeholder={editingRegionId ? "EnterBase Delivery" : "Enter Delivery Price"}
                value={deliveryPrice}
                onChange={(e) => setDeliveryPrice(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-800 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 transition"
              />
            </div>
          </div>

          {/* Action Button at Bottom Right */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSaveRegion}
              className="inline-flex h-12 min-w-[200px] items-center justify-center gap-2 rounded-xl bg-[#fca311] hover:bg-[#e8950c] px-8 text-sm font-extrabold text-slate-900 shadow-sm transition duration-150 cursor-pointer"
            >
              {editingRegionId ? (
                <>
                  <Save className="h-4 w-4 stroke-[2.5]" />
                  <span>Save Changes</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 stroke-[3]" />
                  <span>Add Region</span>
                </>
              )}
            </button>
          </div>
        </div>
      </SlideOver>

      {/* BULK EXPORT SLIDE-OVER (Image 5) */}
      <SlideOver
        open={showBulkExportDrawer}
        onClose={() => setShowBulkExportDrawer(false)}
        title="Bulk Export"
      >
        <div className="space-y-6 pt-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
            {/* Select Date Range */}
            <div>
              <label className="block text-xs font-extrabold text-slate-900 mb-2">
                Select Date Range
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Start Date
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      placeholder="DD/MM/YY"
                      value={exportStartDate}
                      onChange={(e) => setExportStartDate(e.target.value)}
                      onFocus={(e) => (e.target.type = "date")}
                      onBlur={(e) => {
                        if (!e.target.value) e.target.type = "text";
                      }}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 pr-9 cursor-pointer"
                    />
                    <Calendar className="absolute right-3 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    End Date
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      placeholder="DD/MM/YY"
                      value={exportEndDate}
                      onChange={(e) => setExportEndDate(e.target.value)}
                      onFocus={(e) => (e.target.type = "date")}
                      onBlur={(e) => {
                        if (!e.target.value) e.target.type = "text";
                      }}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 pr-9 cursor-pointer"
                    />
                    <Calendar className="absolute right-3 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Region Dropdown */}
            <div>
              <label
                htmlFor="export-region-select"
                className="block text-xs font-extrabold text-slate-900 mb-2"
              >
                Region
              </label>
              <div className="relative">
                <select
                  id="export-region-select"
                  value={exportRegion}
                  onChange={(e) => setExportRegion(e.target.value)}
                  className="w-full h-11 bg-white border border-slate-200 rounded-xl px-4 text-xs font-medium text-slate-700 appearance-none focus:outline-none focus:border-slate-400 cursor-pointer pr-10"
                >
                  <option value="All Regions">All Regions</option>
                  <option value="Greater Vancouver">Greater Vancouver</option>
                  <option value="Vancouver Island">Vancouver Island</option>
                  <option value="Washington">Washington</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Action Button at Bottom Right */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleStartBulkExport}
              className="inline-flex h-12 min-w-[200px] items-center justify-center gap-2 rounded-xl bg-[#fca311] hover:bg-[#e8950c] px-8 text-sm font-extrabold text-slate-900 shadow-sm transition duration-150 cursor-pointer"
            >
              <span>Bulk Export</span>
            </button>
          </div>
        </div>
      </SlideOver>

      {/* CONFIRMATION & SUCCESS MODALS (Exact design matching user screenshots!) */}
      <ConfirmationModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Region?"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete Region"
        cancelText="Cancel"
      />

      <SuccessModal
        open={showDeleteSuccess}
        onClose={() => setShowDeleteSuccess(false)}
        title="Region Deleted"
        message="The region has been successfully deleted."
        buttonText="Okay"
      />

      <ConfirmationModal
        open={showExportConfirm}
        onClose={() => setShowExportConfirm(false)}
        onConfirm={handleConfirmBulkExport}
        title="Download PDF?"
        message="You are about to download the individual PDFs for the selected listings Would you want to proceed with this?"
        confirmText="Download PDF"
        cancelText="Cancel"
      />

      <SuccessModal
        open={showExportSuccess}
        onClose={() => setShowExportSuccess(false)}
        title="Downloading in progress"
        message="The selected PDFs has started downloading. You will be notified when download is complete."
        buttonText="Okay"
      />
    </div>
  );
}
