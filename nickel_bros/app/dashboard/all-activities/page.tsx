"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { SlidersHorizontal, ArrowUpDown, Search, Calendar, X, RotateCcw } from "lucide-react";
import { useCollection } from "@/lib/useCollection";
import { Lead, LEAD_TYPE_LABELS, formatDate } from "@/lib/types";

export default function AllActivitiesPage() {
  const {
    items: leads,
    loading,
    error,
  } = useCollection<Lead>("/leads", { limit: 200, sort: "-createdAt" });
  const [searchTerm, setSearchTerm] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [selectedSort, setSelectedSort] = useState("Newest");
  
  // Date filter state
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [activeDateFilter, setActiveDateFilter] = useState<{ start: string; end: string } | null>(null);

  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  // Close popovers when clicking outside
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

  const handleApplyFilter = () => {
    if (startDate || endDate) {
      setActiveDateFilter({ start: startDate, end: endDate });
    } else {
      setActiveDateFilter(null);
    }
    setShowFilter(false);
  };

  const handleClearFilter = () => {
    setStartDate("");
    setEndDate("");
    setActiveDateFilter(null);
    setShowFilter(false);
  };

  const sortOptions = ["A to Z", "Z to A", "Oldest", "Newest"];

  /** The headline the row shows: who got in touch, and about what. */
  const activityTitle = (lead: Lead) =>
    `${lead.name} \u00b7 ${LEAD_TYPE_LABELS[lead.type] ?? lead.type}`;

  const activityDetail = (lead: Lead) =>
    lead.message?.trim() || lead.company?.trim() || lead.email;

  const assignee = (lead: Lead) =>
    typeof lead.assignedTo === "object" && lead.assignedTo
      ? lead.assignedTo.name
      : "Unassigned";

  // 1. Search Filter
  let processed = leads.filter((lead) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      activityTitle(lead).toLowerCase().includes(term) ||
      activityDetail(lead).toLowerCase().includes(term) ||
      lead.email.toLowerCase().includes(term)
    );
  });

  // 2. Date Range Filter — `createdAt` is ISO, so a plain prefix compare works.
  if (activeDateFilter) {
    processed = processed.filter((lead) => {
      const day = lead.createdAt.slice(0, 10);
      if (activeDateFilter.start && day < activeDateFilter.start) return false;
      if (activeDateFilter.end && day > activeDateFilter.end) return false;
      return true;
    });
  }

  // 3. Sorting Logic
  processed = [...processed].sort((a, b) => {
    if (selectedSort === "A to Z")
      return activityTitle(a).localeCompare(activityTitle(b));
    if (selectedSort === "Z to A")
      return activityTitle(b).localeCompare(activityTitle(a));
    if (selectedSort === "Oldest") return a.createdAt.localeCompare(b.createdAt);
    if (selectedSort === "Newest") return b.createdAt.localeCompare(a.createdAt);
    return 0;
  });

  const formatTime = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "\u2014"
      : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6">
      {/* Breadcrumbs Header */}
      <nav className="flex items-center gap-2 text-xs text-slate-400 font-medium">
        <Link href="/dashboard" className="hover:text-slate-600 transition-colors">
          Home
        </Link>
        <span>&gt;</span>
        <span className="text-[#fca311] font-semibold">All Activities</span>
      </nav>

      {/* Main Header & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            All Activities
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            This is all the activities in these system.
          </p>
        </div>

        {/* Action Controls: Filter, Sort, Search */}
        <div className="flex flex-wrap items-center gap-3 relative">
          {/* Filter By Button & Popover */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setShowFilter(!showFilter);
                setShowSort(false);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 bg-white border rounded-xl text-xs font-semibold transition-colors shadow-sm cursor-pointer ${
                activeDateFilter
                  ? "border-amber-400 text-amber-600 bg-amber-50/50"
                  : "border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span>Filter by</span>
              {activeDateFilter && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              )}
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {/* Date Filter Popover matching user request */}
            {showFilter && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-3xl p-6 shadow-2xl border border-slate-100/80 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-4">
                {activeDateFilter && (
                  <div className="flex justify-end">
                    <button
                      onClick={handleClearFilter}
                      className="text-[11px] text-red-500 hover:underline flex items-center gap-1 cursor-pointer font-medium"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  {/* Start Date Field */}
                  <div>
                    <label className="block text-xs font-bold text-slate-900 mb-1.5">
                      Start Date
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-400 pr-8 cursor-pointer font-medium"
                      />
                      <Calendar className="absolute right-2.5 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                    </div>
                  </div>

                  {/* End Date Field */}
                  <div>
                    <label className="block text-xs font-bold text-slate-900 mb-1.5">
                      End Date
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-400 pr-8 cursor-pointer font-medium"
                      />
                      <Calendar className="absolute right-2.5 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleApplyFilter}
                  className="w-full bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs py-3 rounded-xl shadow-md transition duration-150 cursor-pointer"
                >
                  Filter
                </button>
              </div>
            )}
          </div>

          {/* Sort By Button & Popover matching Image 2 */}
          <div className="relative" ref={sortRef}>
            <button
              onClick={() => {
                setShowSort(!showSort);
                setShowFilter(false);
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
            >
              <span>Sort by: <strong className="text-slate-900 font-bold">{selectedSort}</strong></span>
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {/* Sort Popover */}
            {showSort && (
              <div className="absolute right-0 mt-2 w-36 bg-white rounded-xl py-2 shadow-2xl border border-slate-100 z-50 animate-in fade-in zoom-in-95 duration-150">
                {sortOptions.map((option) => (
                  <button
                    key={option}
                    onClick={() => {
                      setSelectedSort(option);
                      setShowSort(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-medium transition-colors ${
                      selectedSort === option
                        ? "text-slate-900 bg-amber-50 font-bold"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Input Box */}
          <div className="relative flex items-center min-w-[220px]">
            <Search className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-400 shadow-sm"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-3 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Active Filter Badges */}
      {activeDateFilter && (
        <div className="flex items-center gap-2 text-xs text-slate-600 bg-amber-50/80 border border-amber-200/80 px-4 py-2 rounded-xl">
          <span className="font-semibold text-slate-800">Active Date Filter:</span>
          <span>
            {activeDateFilter.start || "Start"} &rarr; {activeDateFilter.end || "End"}
          </span>
          <button
            onClick={handleClearFilter}
            className="ml-auto text-amber-700 hover:text-amber-900 font-bold underline cursor-pointer"
          >
            Clear Filter
          </button>
        </div>
      )}

      {/* Activity Breakdown Banner */}
      <div className="bg-slate-100/70 py-3.5 px-6 rounded-xl flex items-center justify-between">
        <h2 className="text-xs font-bold text-slate-700 tracking-wide">
          Activity Breakdown
        </h2>
        <span className="text-[11px] font-semibold text-slate-400">
          Showing {processed.length} results
        </span>
      </div>

      {/* Activity Table List */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100/80 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs font-medium">
            Loading activity\u2026
          </div>
        ) : error ? (
          <div className="p-12 text-center text-xs font-semibold text-rose-600">
            {error}
          </div>
        ) : processed.length > 0 ? (
          processed.map((lead) => (
            <div
              key={lead._id}
              className="py-3.5 px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 hover:bg-slate-50/50 transition-colors duration-150"
            >
              <div className="flex-1 flex flex-col md:flex-row md:items-center justify-between gap-1 md:gap-4">
                <span className="font-bold text-xs text-slate-900 min-w-[280px]">
                  {activityTitle(lead)}
                </span>
                <span className="text-xs text-slate-500 font-normal line-clamp-1">
                  {activityDetail(lead)}
                </span>
              </div>

              <div className="flex items-center gap-3 text-slate-500 text-xs shrink-0 self-end sm:self-center">
                <span>{formatDate(lead.createdAt)}</span>
                <span className="border-l border-slate-200 pl-3 tabular-nums">
                  {formatTime(lead.createdAt)}
                </span>
                <span className="border-l border-slate-200 pl-3 min-w-[75px] text-right">
                  {assignee(lead)}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="p-12 text-center text-slate-500 text-xs font-medium">
            {leads.length === 0
              ? "No activity yet. Enquiries from the website land here."
              : "No activities match your selected filter criteria."}
          </div>
        )}
      </div>

    </div>
  );
}
