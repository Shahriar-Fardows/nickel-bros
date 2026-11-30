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
  Eye,
  Calendar,
} from "lucide-react";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError, fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { Post, text as localText, formatDate } from "@/lib/types";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";

export default function BlogManagementPage() {
  const {
    items: blogs,
    loading,
    error,
    reload,
  } = useCollection<Post>("/posts", { limit: 200, sort: "-createdAt" });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"ALL" | "Residential" | "Industrial">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Popover States
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [selectedSort, setSelectedSort] = useState<string>("Newest");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  // Modal States
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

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

  // Calculate live tab counts
  const totalCount = blogs.length;
  // `both` counts on either side — it is published to both businesses.
  const residentialCount = useMemo(
    () => blogs.filter((b) => b.division !== "industrial").length,
    [blogs]
  );
  const industrialCount = useMemo(
    () => blogs.filter((b) => b.division !== "residential").length,
    [blogs]
  );

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/posts/${deleteTarget._id}`);
      setDeleteTarget(null);
      setShowDeleteSuccess(true);
      reload();
    } catch (err) {
      setDeleteTarget(null);
      setSaveError(
        err instanceof ApiError ? err.message : "Could not delete the blog post."
      );
    }
  };

  /** The byline: a populated author, the free-text override, or nothing. */
  const authorName = (post: Post) => {
    if (typeof post.author === "object" && post.author) return post.author.name;
    return post.authorName?.trim() || "\u2014";
  };

  const businessLabel = (post: Post) =>
    post.division === "residential"
      ? "Residential"
      : post.division === "industrial"
        ? "Industrial"
        : "Both";

  // Filter & Sort blogs
  const filteredBlogs = useMemo(() => {
    return blogs
      .filter((blog) => {
        // Tab filtering
        if (activeTab === "Residential" && blog.division === "industrial")
          return false;
        if (activeTab === "Industrial" && blog.division === "residential")
          return false;

        // Search filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesTitle = localText(blog.title).toLowerCase().includes(q);
          const matchesDesc = localText(blog.excerpt).toLowerCase().includes(q);
          const matchesAuthor = authorName(blog).toLowerCase().includes(q);
          if (!matchesTitle && !matchesDesc && !matchesAuthor) return false;
        }

        // Date range filter — `createdAt` is ISO, so a prefix compare works.
        const day = blog.createdAt.slice(0, 10);
        if (startDate && day < startDate) return false;
        if (endDate && day > endDate) return false;

        return true;
      })
      .sort((a, b) => {
        if (selectedSort === "Featured") {
          if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
          return b.createdAt.localeCompare(a.createdAt);
        }
        if (selectedSort === "A to Z")
          return localText(a.title).localeCompare(localText(b.title));
        if (selectedSort === "Z to A")
          return localText(b.title).localeCompare(localText(a.title));
        if (selectedSort === "Oldest") return a.createdAt.localeCompare(b.createdAt);
        if (selectedSort === "Newest") return b.createdAt.localeCompare(a.createdAt);
        return 0;
      });
  }, [blogs, activeTab, searchQuery, selectedSort, startDate, endDate]);

  const handleApplyFilter = () => {
    setShowFilter(false);
  };

  const sortOptions = ["Featured", "A to Z", "Z to A", "Oldest", "Newest"];

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Blog Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-normal mt-1 max-w-3xl">
            Publishing workflow for editorial content — house move tours, storage lot tours, workshops, and major-move announcements.
          </p>
        </div>

        <Link
          href="/dashboard/blog-management/add-blog"
          className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Add a New Blog</span>
        </Link>
      </div>

      {/* Filter Tabs & Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left Side: Filter Tabs Pills */}
        <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1 lg:pb-0">
          <div className="flex items-center bg-slate-100/80 p-1 rounded-xl gap-1">
            {/* All Tab */}
            <button
              onClick={() => setActiveTab("ALL")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "ALL"
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200/60"
                  : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
              }`}
            >
              <span>All</span>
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

            {/* Residential Tab */}
            <button
              onClick={() => setActiveTab("Residential")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "Residential"
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200/60"
                  : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
              }`}
            >
              <span>Residential</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === "Residential"
                    ? "bg-slate-100 text-slate-700"
                    : "bg-slate-200/60 text-slate-600"
                }`}
              >
                {residentialCount}
              </span>
            </button>

            {/* Industrial Tab */}
            <button
              onClick={() => setActiveTab("Industrial")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "Industrial"
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200/60"
                  : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
              }`}
            >
              <span>Insdustrial</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === "Industrial"
                    ? "bg-slate-100 text-slate-700"
                    : "bg-slate-200/60 text-slate-600"
                }`}
              >
                {industrialCount}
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

      {/* Main Blog Management Data Table (Exact match for Mockups #2, #3, #4) */}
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
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead>
              <tr className="border-b border-slate-100 bg-[#f8fafc] text-slate-800 text-sm font-bold">
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Blog Title</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Description</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Date Published</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Published By</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Business</th>
                <th className="py-4 px-6 text-right font-bold text-slate-900 text-sm">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 font-medium text-sm">
                    Loading blog posts\u2026
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm font-semibold text-rose-600">
                    {error}
                  </td>
                </tr>
              ) : filteredBlogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 font-medium text-sm">
                    No blog posts found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredBlogs.map((blog) => (
                  <tr
                    key={blog._id}
                    className="hover:bg-slate-50/60 transition-colors duration-150"
                  >
                    {/* Blog Title with Thumbnail */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg overflow-hidden relative shrink-0 bg-slate-100 border border-slate-200/60">
                          {blog.thumbnail?.url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={fileUrl(blog.thumbnail.thumbnailUrl || blog.thumbnail.url)}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <span className="font-bold text-slate-800 text-sm">
                          {localText(blog.title)}
                        </span>
                        {blog.isFeatured && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300/60 shrink-0">
                            Featured
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Description */}
                    <td className="py-4 px-6 text-slate-600 font-medium text-xs max-w-xs truncate">
                      {localText(blog.excerpt)}
                    </td>

                    {/* Date Published */}
                    <td className="py-4 px-6 text-slate-600 font-medium text-xs">
                      {formatDate(blog.publishedAt || blog.createdAt)}
                    </td>

                    {/* Published By */}
                    <td className="py-4 px-6 text-slate-600 font-medium text-xs">
                      {authorName(blog)}
                    </td>

                    {/* Business */}
                    <td className="py-4 px-6 text-slate-600 font-medium text-xs">
                      {businessLabel(blog)}
                    </td>

                    {/* Action Icons (Eye, Trash, Edit) */}
                    <td className="py-3 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/dashboard/blog-management/add-blog?id=${blog._id}`}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
                          title="Preview Blog"
                        >
                          <Eye className="w-4 h-4 stroke-[1.75]" />
                        </Link>

                        <button
                          onClick={() => setDeleteTarget(blog)}
                          className="p-1 text-rose-400 hover:text-rose-600 rounded transition cursor-pointer"
                          title="Delete Blog"
                        >
                          <Trash2 className="w-4 h-4 stroke-[1.75]" />
                        </button>

                        <Link
                          href={`/dashboard/blog-management/add-blog?id=${blog._id}`}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
                          title="Edit Blog"
                        >
                          <Edit3 className="w-4 h-4 stroke-[1.75]" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table></WideOnly>

          <RecordList empty="No blog posts found.">
            {!loading &&
              !error &&
              filteredBlogs.map((blog) => (
                <RecordRow
                  key={blog._id}
                  href={`/dashboard/blog-management/add-blog?id=${blog._id}`}
                  thumbnail={blog.thumbnail}
                  title={localText(blog.title)}
                  value={formatDate(blog.publishedAt || blog.createdAt)}
                  meta={[authorName(blog), businessLabel(blog)]}
                  actions={
                    <>
                      <button
                        onClick={() => setDeleteTarget(blog)}
                        title="Delete post"
                        className={`${RECORD_ACTION} text-rose-400 hover:bg-rose-50 hover:text-rose-600`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <Link
                        href={`/dashboard/blog-management/add-blog?id=${blog._id}`}
                        title="Edit post"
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

      {/* CONFIRMATION & SUCCESS MODALS */}
      <ConfirmationModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Blog Post?"
        message={`Are you sure you want to delete "${localText(deleteTarget?.title)}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
      />

      <SuccessModal
        open={showDeleteSuccess}
        onClose={() => setShowDeleteSuccess(false)}
        title="Blog Post Deleted"
        message="The blog post has been successfully deleted."
        buttonText="Okay"
      />
    </div>
  );
}
