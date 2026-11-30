"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ChevronRight,
  Edit3,
  Search,
  Trash2,
  MoreHorizontal,
  Save,
} from "lucide-react";
import SlideOver from "@/components/ui/SlideOver";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError, fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import {
  BannerTag,
  DeliveryZone,
  House,
  Project,
  exclusionsToText,
  formatMoney,
  text as localText,
  textToExclusions,
} from "@/lib/types";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";

export default function RegionDetailsPage() {
  const params = useParams();
  const zoneId = (params?.id as string) || "";

  const [activeTab, setActiveTab] = useState<"Residential" | "Industrial">(
    "Residential"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Region Details Data
  const [zone, setZone] = useState<DeliveryZone | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  // Edit Drawer State
  const [showEditDrawer, setShowEditDrawer] = useState(false);
  const [editRegionName, setEditRegionName] = useState("");
  const [editDeliveryPrice, setEditDeliveryPrice] = useState("");
  const [editExclusions, setEditExclusions] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<
    { kind: "house" | "project"; id: string; name: string } | null
  >(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  useEffect(() => {
    if (!zoneId) return;
    let cancelled = false;

    api
      .get<DeliveryZone>(`/calculator/admin/zones/${zoneId}`)
      .then((doc) => {
        if (cancelled) return;
        setZone(doc);
        setEditRegionName(doc.name);
        setEditDeliveryPrice(String(doc.baseFee ?? ""));
        setEditExclusions(exclusionsToText(doc.exclusions));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setPageError(
          err instanceof ApiError ? err.message : "Could not load the region."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [zoneId]);

  const regionName = zone?.name ?? "";

  // Listings that belong to this region. Houses carry `region`; industrial
  // projects are grouped by client, which the designs label "Region".
  const {
    items: houses,
    loading: housesLoading,
    reload: reloadHouses,
  } = useCollection<House>("/houses", {
    region: regionName || undefined,
    limit: 100,
    sort: "-createdAt",
  });

  const {
    items: projects,
    loading: projectsLoading,
    reload: reloadProjects,
  } = useCollection<Project>("/projects", {
    client: regionName || undefined,
    limit: 100,
    sort: "-createdAt",
  });

  const bannerLabel = (item: House | Project) =>
    typeof item.bannerTag === "object" && item.bannerTag
      ? localText((item.bannerTag as BannerTag).title)
      : "\u2014";

  // Filter listings by search
  const filteredResidential = useMemo(() => {
    if (!searchTerm.trim()) return houses;
    const q = searchTerm.toLowerCase();
    return houses.filter(
      (item) =>
        localText(item.title).toLowerCase().includes(q) ||
        (item.region ?? "").toLowerCase().includes(q)
    );
  }, [houses, searchTerm]);

  const filteredIndustrial = useMemo(() => {
    if (!searchTerm.trim()) return projects;
    const q = searchTerm.toLowerCase();
    return projects.filter(
      (item) =>
        localText(item.title).toLowerCase().includes(q) ||
        localText(item.excerpt).toLowerCase().includes(q) ||
        (item.sector ?? "").toLowerCase().includes(q)
    );
  }, [projects, searchTerm]);

  // Handle Save Edit Region Details
  const handleSaveEdit = async () => {
    if (saving || !zoneId) return;
    setSaving(true);
    setPageError(null);
    try {
      const updated = await api.patch<DeliveryZone>(
        `/calculator/admin/zones/${zoneId}`,
        {
          name: editRegionName.trim(),
          baseFee: parseFloat(editDeliveryPrice) || 0,
          exclusions: textToExclusions(editExclusions),
        }
      );
      setZone(updated);
      setShowEditDrawer(false);
    } catch (err) {
      setPageError(
        err instanceof ApiError ? err.message : "Could not save the region."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      if (target.kind === "house") {
        await api.delete(`/houses/${target.id}`);
        reloadHouses();
      } else {
        await api.delete(`/projects/${target.id}`);
        reloadProjects();
      }
      setShowDeleteSuccess(true);
    } catch (err) {
      setPageError(
        err instanceof ApiError ? err.message : "Could not delete the listing."
      );
    }
  };

  // Selection handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const currentIds =
        activeTab === "Residential"
          ? filteredResidential.map((r) => r._id)
          : filteredIndustrial.map((i) => i._id);
      setSelectedIds(currentIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const currentCount =
    activeTab === "Residential"
      ? filteredResidential.length
      : filteredIndustrial.length;
  const isAllSelected = currentCount > 0 && selectedIds.length === currentCount;
  const listLoading =
    activeTab === "Residential" ? housesLoading : projectsLoading;

  if (loading) {
    return (
      <p className="py-16 text-center text-sm font-medium text-slate-500">
        Loading the region\u2026
      </p>
    );
  }

  if (!zone) {
    return (
      <div className="space-y-4 py-16 text-center">
        <p className="text-sm font-semibold text-rose-600">
          {pageError ?? "That region could not be found."}
        </p>
        <Link
          href="/dashboard/region-management"
          className="text-sm font-semibold text-slate-900 underline underline-offset-4"
        >
          Back to Region Management
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs font-semibold text-slate-400">
        <Link
          href="/dashboard/region-management"
          className="hover:text-slate-700 transition"
        >
          Region Management
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
        <span className="text-slate-800 font-bold">Region Details</span>
      </nav>

      {/* Page Title & Status Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col items-start gap-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {regionName}
          </h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              zone.isActive
                ? "border-emerald-200/60 bg-emerald-50 text-emerald-600"
                : "border-slate-200 bg-slate-50 text-slate-600"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                zone.isActive ? "bg-emerald-500" : "bg-slate-400"
              }`}
            />
            {zone.isActive ? "Active" : "Inactive"}
          </span>
        </div>

        <button
          onClick={() => {
            setEditRegionName(zone.name);
            setEditDeliveryPrice(String(zone.baseFee ?? ""));
            setEditExclusions(exclusionsToText(zone.exclusions));
            setShowEditDrawer(true);
          }}
          className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Edit3 className="w-4 h-4 stroke-[2.5]" />
          <span>Edit Region Details</span>
        </button>
      </div>

      {pageError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {pageError}
        </p>
      )}

      {/* Region Details Summary Card (Exact match for Images 3 & 4) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">
          Region Details
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {/* Base Delivery Block */}
          <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100">
            <span className="text-xs font-semibold text-slate-500 block mb-1">
              Base Delivery
            </span>
            <span className="text-base font-extrabold text-slate-900 tabular-nums">
              {formatMoney(zone.baseFee, zone.currency)}
            </span>
          </div>

          {/* Exclusions Block */}
          <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100">
            <span className="text-xs font-semibold text-slate-500 block mb-1">
              Exclusions
            </span>
            <span className="text-sm font-bold text-slate-800">
              {exclusionsToText(zone.exclusions) || "\u2014"}
            </span>
          </div>
        </div>
      </div>

      {/* Project Listings Section Header */}
      <div className="space-y-4 pt-2">
        <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
          Project Listings
        </h2>

        {/* Toolbar: Tabs & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          {/* Residential vs Industrial Tabs */}
          <div className="inline-flex items-center bg-slate-100/80 p-1 rounded-xl gap-1 border border-slate-200/60 max-w-max">
            <button
              onClick={() => {
                setActiveTab("Residential");
                setSelectedIds([]);
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "Residential"
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200/60"
                  : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
              }`}
            >
              <span>Residential</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 tabular-nums">
                {houses.length}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab("Industrial");
                setSelectedIds([]);
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "Industrial"
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200/60"
                  : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
              }`}
            >
              <span>Industrial</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 tabular-nums">
                {projects.length}
              </span>
            </button>
          </div>

          {/* Search Input Bar */}
          <div className="relative sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 transition shadow-2xs"
            />
          </div>
        </div>

        {/* Listings Data Table Container */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <TableFrame>
            <WideOnly>
            {activeTab === "Residential" ? (
              /* Residential Listings Table (Image 4) */
              <table className="w-full text-left border-collapse min-w-[850px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-[#f8fafc] text-slate-800 text-sm font-bold">
                    <th className="py-4 px-4 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={handleSelectAll}
                        className="w-4 h-4 rounded border-slate-300 accent-[#fca311] focus:ring-[#fca311] cursor-pointer"
                      />
                    </th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Listing Name</th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Price</th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Square Feet</th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Region</th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Banner Tag</th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {listLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-sm font-medium text-slate-400">
                        Loading listings\u2026
                      </td>
                    </tr>
                  ) : filteredResidential.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-sm font-medium text-slate-500">
                        No residential listings in this region yet.
                      </td>
                    </tr>
                  ) : (
                  filteredResidential.map((item) => (
                    <tr
                      key={item._id}
                      className="hover:bg-slate-50/60 transition-colors duration-150"
                    >
                      <td className="py-2.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item._id)}
                          onChange={() => handleSelectOne(item._id)}
                          className="w-4 h-4 rounded border-slate-300 accent-[#fca311] focus:ring-[#fca311] cursor-pointer"
                        />
                      </td>

                      {/* Listing Name with Image Thumbnail */}
                      <td className="py-2.5 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-5 rounded overflow-hidden relative shrink-0 bg-slate-100 border border-slate-200/60">
                            {item.thumbnail?.url ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={fileUrl(item.thumbnail.thumbnailUrl || item.thumbnail.url)}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </div>
                          <Link
                            href={`/dashboard/residential-listing/${item._id}`}
                            className="font-bold text-slate-900 text-sm hover:text-[#fca311] transition-colors"
                          >
                            {localText(item.title)}
                          </Link>
                        </div>
                      </td>

                      <td className="py-2.5 px-6 font-normal text-slate-800 text-sm tabular-nums">
                        {formatMoney(item.price, item.currency)}
                      </td>

                      <td className="py-2.5 px-6 font-normal text-slate-800 text-sm tabular-nums">
                        {item.squareFeet
                          ? `${item.squareFeet.toLocaleString()} sq.ft`
                          : "\u2014"}
                      </td>

                      <td className="py-2.5 px-6 font-normal text-slate-800 text-sm">
                        {item.region || "\u2014"}
                      </td>

                      <td className="py-2.5 px-6 font-normal text-slate-800 text-sm">
                        {bannerLabel(item)}
                      </td>

                      <td className="py-2.5 px-6">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              setDeleteTarget({
                                kind: "house",
                                id: item._id,
                                name: localText(item.title),
                              })
                            }
                            className="p-0.5 text-rose-500 hover:text-rose-700 rounded transition cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4 stroke-[1.75]" />
                          </button>
                          <Link
                            href={`/dashboard/residential-listing/edit-listing/${item._id}`}
                            className="p-0.5 text-slate-500 hover:text-slate-900 rounded transition cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4 stroke-[1.75]" />
                          </Link>
                          <Link
                            href={`/dashboard/residential-listing/${item._id}`}
                            className="p-0.5 text-slate-500 hover:text-slate-900 rounded transition cursor-pointer"
                            title="Open listing"
                          >
                            <MoreHorizontal className="w-4 h-4 stroke-[1.75]" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                  )}
                </tbody>
              </table>
            ) : (
              /* Industrial Listings Table (Image 3) */
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-[#f8fafc] text-slate-800 text-sm font-bold">
                    <th className="py-4 px-4 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={handleSelectAll}
                        className="w-4 h-4 rounded border-slate-300 accent-[#fca311] focus:ring-[#fca311] cursor-pointer"
                      />
                    </th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Title</th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Subtext</th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Region</th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Portfolio feature</th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Sector</th>
                    <th className="py-4 px-6 font-bold text-slate-900 text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {listLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-sm font-medium text-slate-400">
                        Loading projects\u2026
                      </td>
                    </tr>
                  ) : filteredIndustrial.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-sm font-medium text-slate-500">
                        No industrial projects in this region yet.
                      </td>
                    </tr>
                  ) : (
                  filteredIndustrial.map((item) => (
                    <tr
                      key={item._id}
                      className="hover:bg-slate-50/60 transition-colors duration-150"
                    >
                      <td className="py-2.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item._id)}
                          onChange={() => handleSelectOne(item._id)}
                          className="w-4 h-4 rounded border-slate-300 accent-[#fca311] focus:ring-[#fca311] cursor-pointer"
                        />
                      </td>

                      {/* Title with Industrial Thumbnail */}
                      <td className="py-2.5 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-5 rounded overflow-hidden relative shrink-0 bg-slate-100 border border-slate-200/60">
                            {item.thumbnail?.url ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={fileUrl(item.thumbnail.thumbnailUrl || item.thumbnail.url)}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </div>
                          <Link
                            href={`/dashboard/industrial-portfolio/${item._id}`}
                            className="font-bold text-slate-900 text-sm hover:text-[#fca311] transition-colors"
                          >
                            {localText(item.title)}
                          </Link>
                        </div>
                      </td>

                      <td className="py-4 px-6 font-medium text-slate-600 text-xs max-w-xs truncate">
                        {localText(item.excerpt)}
                      </td>

                      <td className="py-2.5 px-6 font-normal text-slate-800 text-sm">
                        {item.client || "\u2014"}
                      </td>

                      {/* Portfolio Feature Pill */}
                      <td className="py-2.5 px-6">
                        {item.isFeatured ? (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/60 text-xs font-bold">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            Featured
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 text-slate-600 border border-slate-200 text-xs font-bold">
                            <span className="w-2 h-2 rounded-full bg-slate-400" />
                            Not featured
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-6 font-normal text-slate-800 text-sm">
                        {item.sector || "\u2014"}
                      </td>

                      <td className="py-2.5 px-6">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              setDeleteTarget({
                                kind: "project",
                                id: item._id,
                                name: localText(item.title),
                              })
                            }
                            className="p-0.5 text-rose-500 hover:text-rose-700 rounded transition cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4 stroke-[1.75]" />
                          </button>
                          <Link
                            href={`/dashboard/industrial-portfolio/edit-project/${item._id}`}
                            className="p-0.5 text-slate-500 hover:text-slate-900 rounded transition cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4 stroke-[1.75]" />
                          </Link>
                          <Link
                            href={`/dashboard/industrial-portfolio/${item._id}`}
                            className="p-0.5 text-slate-500 hover:text-slate-900 rounded transition cursor-pointer"
                            title="Open project"
                          >
                            <MoreHorizontal className="w-4 h-4 stroke-[1.75]" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                  )}
                </tbody>
              </table>
            )}</WideOnly>

          <RecordList
            empty={
              activeTab === "Residential"
                ? "No residential listings in this region yet."
                : "No industrial projects in this region yet."
            }
          >
            {!listLoading &&
              (activeTab === "Residential"
                ? filteredResidential.map((item) => (
                    <RecordRow
                      key={item._id}
                      href={`/dashboard/residential-listing/${item._id}`}
                      thumbnail={item.thumbnail}
                      title={localText(item.title)}
                      value={formatMoney(item.price, item.currency)}
                      meta={[
                        item.squareFeet
                          ? `${item.squareFeet.toLocaleString()} sq.ft`
                          : null,
                        item.region || null,
                        bannerLabel(item),
                      ]}
                      actions={
                        <>
                          <button
                            onClick={() =>
                              setDeleteTarget({
                                kind: "house",
                                id: item._id,
                                name: localText(item.title),
                              })
                            }
                            title="Delete listing"
                            className={`${RECORD_ACTION} text-rose-500 hover:bg-rose-50 hover:text-rose-700`}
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
                        </>
                      }
                    />
                  ))
                : filteredIndustrial.map((item) => (
                    <RecordRow
                      key={item._id}
                      href={`/dashboard/industrial-portfolio/${item._id}`}
                      thumbnail={item.thumbnail}
                      title={localText(item.title)}
                      value={item.sector || undefined}
                      meta={[
                        item.client || null,
                        item.isFeatured ? "Featured" : null,
                      ]}
                      actions={
                        <>
                          <button
                            onClick={() =>
                              setDeleteTarget({
                                kind: "project",
                                id: item._id,
                                name: localText(item.title),
                              })
                            }
                            title="Delete project"
                            className={`${RECORD_ACTION} text-rose-500 hover:bg-rose-50 hover:text-rose-700`}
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
                  )))}
          </RecordList>
          </TableFrame>
        </div>
      </div>

      {/* EDIT REGION DETAILS DRAWER (Image 1) */}
      <SlideOver
        open={showEditDrawer}
        onClose={() => setShowEditDrawer(false)}
        title="Edit Region Details"
      >
        <div className="space-y-6 pt-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <label
                htmlFor="edit-region-name-field"
                className="mb-2 block text-xs font-extrabold text-slate-900"
              >
                Region
              </label>
              <input
                id="edit-region-name-field"
                type="text"
                placeholder="Enter Region"
                value={editRegionName}
                onChange={(e) => setEditRegionName(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-800 placeholder:text-slate-300 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 transition"
              />
            </div>

            <div>
              <label
                htmlFor="edit-price-field"
                className="mb-2 block text-xs font-extrabold text-slate-900"
              >
                Delivery Price
              </label>
              <input
                id="edit-price-field"
                type="text"
                placeholder="EnterBase Delivery"
                value={editDeliveryPrice}
                onChange={(e) => setEditDeliveryPrice(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 transition"
              />
            </div>

            <div>
              <label
                htmlFor="edit-exclusions-field"
                className="mb-2 block text-xs font-extrabold text-slate-900"
              >
                Exclusions
              </label>
              <input
                id="edit-exclusions-field"
                type="text"
                placeholder="Ferry, permits, foundation"
                value={editExclusions}
                onChange={(e) => setEditExclusions(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 transition"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSaveEdit}
              className="inline-flex h-12 min-w-[200px] items-center justify-center gap-2 rounded-xl bg-[#fca311] hover:bg-[#e8950c] px-8 text-sm font-extrabold text-slate-900 shadow-sm transition duration-150 cursor-pointer"
            >
              <Save className="h-4 w-4 stroke-[2.5]" />
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      </SlideOver>

      {/* CONFIRMATION & SUCCESS MODALS */}
      <ConfirmationModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Listing?"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
      />

      <SuccessModal
        open={showDeleteSuccess}
        onClose={() => setShowDeleteSuccess(false)}
        title="Listing Deleted"
        message="The project listing has been successfully deleted."
        buttonText="Okay"
      />
    </div>
  );
}
