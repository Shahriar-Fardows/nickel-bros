"use client";

import React, { Suspense, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Printer,
  Download,
  Trash2,
  Edit3,
  MoreHorizontal,
  X,
  Plus,
  Minus,
  RotateCw,
  Bed,
  Bath,
  Maximize2,
  MapPin,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import { Query, fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { downloadElementAsPdf } from "@/lib/pdf";
import {
  BannerTag,
  House,
  formatMoney,
  text as localText,
} from "@/lib/types";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";

function PrintsheetPreview() {
  const searchParams = useSearchParams();
  // Memo keys must be simple expressions, so snapshot the query string first.
  const searchKey = searchParams.toString();

  // The filters chosen on the Print Sheet screen arrive as query params. Sold
  // and unpublished listings never belong on a marketing sheet.
  const query = useMemo(() => {
    const next: Query = {
      status: "published",
      "houseStatus[ne]": "sold",
      limit: 100,
      sort: "-createdAt",
    };

    const region = searchParams.get("region");
    if (region) next.region = region;

    const bannerTag = searchParams.get("bannerTag");
    if (bannerTag) next.bannerTag = bannerTag;

    const price = searchParams.get("price");
    if (price) {
      const [min, max] = price.split("-");
      if (min) next["price[gte]"] = min;
      if (max) next["price[lte]"] = max;
    }

    return next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey]);

  const {
    items: listings,
    loading,
    error,
  } = useCollection<House>("/houses", query);

  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[] | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const visible = listings.filter((l) => !removedIds.includes(l._id));

  // Everything is selected until the admin deselects something.
  const selected = selectedIds ?? visible.map((l) => l._id);

  // PDF Viewer Modal state
  const [showPdfViewer, setShowPdfViewer] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  // Bulk Download Popups state
  const [showDownloadConfirm, setShowDownloadConfirm] = useState(false);
  const [showDownloadProgress, setShowDownloadProgress] = useState(false);

  // Delete Modal state
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Selection handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedIds(e.target.checked ? visible.map((l) => l._id) : []);
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds(
      selected.includes(id)
        ? selected.filter((i) => i !== id)
        : [...selected, id]
    );
  };

  const isAllSelected = visible.length > 0 && selected.length === visible.length;

  /**
   * Removing a listing here only drops it from this sheet. Archiving it in
   * the database is the Residential Listing screen's job.
   */
  const handleDeleteListing = (id: string) => {
    setRemovedIds((prev) => [...prev, id]);
    setSelectedIds(selected.filter((i) => i !== id));
    setDeleteTargetId(null);
  };

  const handleBulkDownload = async () => {
    setShowDownloadConfirm(false);
    if (!sheetRef.current) {
      // The sheet only exists while the viewer is open.
      setShowPdfViewer(true);
      return;
    }
    setShowDownloadProgress(true);
    try {
      await downloadElementAsPdf(sheetRef.current, "nickel-bros-print-sheet.pdf");
    } catch {
      setSaveError("Could not build the PDF. Check the photos have loaded.");
    }
  };

  const sheetListings = visible.filter((l) => selected.includes(l._id));

  const bannerLabel = (house: House) =>
    typeof house.bannerTag === "object" && house.bannerTag
      ? localText((house.bannerTag as BannerTag).title)
      : "\u2014";

  const sqftLabel = (house: House) =>
    house.squareFeet ? `${house.squareFeet.toLocaleString()} sq.ft` : "\u2014";

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs font-semibold text-slate-400">
        <Link
          href="/dashboard/print-sheet"
          className="hover:text-slate-700 transition"
        >
          Print Sheet
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
        <span className="text-slate-800 font-bold">Printsheet Preview</span>
      </nav>

      {/* Page Title & Top Right Actions (Mockup #2) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Print sheet
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-normal mt-1">
            Here are all the lisitngs generated. Proceed to download PDF
          </p>
        </div>

        {/* Top Right Action Buttons */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setShowPdfViewer(true)}
            className="px-5 py-2.5 bg-[#eef2f6] hover:bg-slate-200 text-slate-800 font-extrabold text-xs sm:text-sm rounded-xl transition duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
          >
            <Printer className="w-4 h-4 stroke-[2.5]" />
            <span>Print Listing</span>
          </button>

          <button
            onClick={() => setShowDownloadConfirm(true)}
            className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span>Bulk Download</span>
          </button>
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

      {/* Selection Card Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
        <input
          type="checkbox"
          checked={isAllSelected}
          onChange={handleSelectAll}
          className="w-4 h-4 rounded border-slate-300 accent-[#fca311] focus:ring-[#fca311] cursor-pointer"
        />
        <span className="text-xs sm:text-sm font-extrabold text-slate-900">
          {selected.length} Listing Selected
        </span>
      </div>

      {/* Main Listings Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <TableFrame>
          <WideOnly>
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
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm font-medium text-slate-400">
                    Loading listings\u2026
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm font-semibold text-rose-600">
                    {error}
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm font-medium text-slate-500">
                    No published listings match those filters.
                  </td>
                </tr>
              ) : (
                visible.map((item) => (
                <tr
                  key={item._id}
                  className="hover:bg-slate-50/60 transition-colors duration-150"
                >
                  <td className="py-2.5 px-4 text-center">
                    <input
                      type="checkbox"
                      checked={selected.includes(item._id)}
                      onChange={() => handleSelectOne(item._id)}
                      className="w-4 h-4 rounded border-slate-300 accent-[#fca311] focus:ring-[#fca311] cursor-pointer"
                    />
                  </td>

                  {/* Listing Name with Image Thumbnail */}
                  <td className="py-2.5 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg overflow-hidden relative shrink-0 bg-slate-100 border border-slate-200/60">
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

                  <td className="py-2.5 px-6 font-normal text-slate-800 text-sm tabular-nums">
                    {formatMoney(item.price, item.currency)}
                  </td>

                  <td className="py-2.5 px-6 font-normal text-slate-800 text-sm tabular-nums">
                    {sqftLabel(item)}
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
                        onClick={() => setDeleteTargetId(item._id)}
                        className="p-0.5 text-rose-500 hover:text-rose-700 rounded transition cursor-pointer"
                        title="Remove from this sheet"
                      >
                        <Trash2 className="w-4 h-4 stroke-[1.75]" />
                      </button>
                      <Link
                        href={`/dashboard/residential-listing/edit-listing/${item._id}`}
                        className="p-0.5 text-slate-500 hover:text-slate-900 rounded transition cursor-pointer"
                        title="Edit listing"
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
          </table></WideOnly>

          <RecordList empty="No published listings match those filters.">
            {!loading &&
              !error &&
              visible.map((item) => (
                <RecordRow
                  key={item._id}
                  href={`/dashboard/residential-listing/${item._id}`}
                  thumbnail={item.thumbnail}
                  title={localText(item.title)}
                  value={formatMoney(item.price, item.currency)}
                  select={
                    <input
                      type="checkbox"
                      checked={selected.includes(item._id)}
                      onChange={() => handleSelectOne(item._id)}
                      aria-label={`Select ${localText(item.title)}`}
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#fca311]"
                    />
                  }
                  meta={[sqftLabel(item), item.region || null, bannerLabel(item)]}
                  actions={
                    <>
                      <button
                        onClick={() => setDeleteTargetId(item._id)}
                        title="Remove from this sheet"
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
              ))}
          </RecordList>
        </TableFrame>
      </div>

      {/* PDF VIEWER / PRINT PREVIEW MODAL (Exact match for Mockup #1) */}
      {showPdfViewer && (
        <div className="fixed inset-0 z-50 bg-[#1e1e1e] flex flex-col animate-in fade-in duration-200">
          {/* PDF Viewer Top Navigation Bar */}
          <div className="h-12 bg-[#2d2d2d] text-slate-300 px-4 sm:px-6 flex items-center justify-between border-b border-slate-700 text-xs shrink-0 select-none">
            <div className="flex items-center gap-3">
              <span className="font-extrabold text-white tracking-wider">
                HOMES FOR SALE
              </span>
            </div>

            {/* Page & Zoom Toolbar Controls */}
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-[#1e1e1e] px-2 py-1 rounded text-[11px] font-mono text-slate-300">
                1 / {Math.max(1, Math.ceil(sheetListings.length / 5))}
              </div>
              <span className="text-slate-600">|</span>
              <div className="flex items-center gap-2">
                <button className="p-1 hover:text-white transition">
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-semibold text-slate-200">
                  100%
                </span>
                <button className="p-1 hover:text-white transition">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="text-slate-600">|</span>
              <button className="p-1 hover:text-white transition" title="Rotate">
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Right Action Icons */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowPdfViewer(false);
                  setShowDownloadConfirm(true);
                }}
                className="p-1.5 hover:text-white transition"
                title="Download PDF"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={() => window.print()}
                className="p-1.5 hover:text-white transition"
                title="Print"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowPdfViewer(false)}
                className="p-1.5 hover:text-white transition text-slate-400"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* PDF Printable Document Content Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center bg-[#1e1e1e]">
            <div
              ref={sheetRef}
              className="print-sheet bg-white rounded-2xl max-w-4xl w-full p-6 sm:p-10 shadow-2xl text-slate-900 space-y-6"
            >
              {/* Document Sheet Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Homes for sale
                  </h2>
                  <p className="text-xs text-slate-600 font-semibold uppercase tracking-wider mt-0.5">
                    NICKEL BROS - RELOCATABLE HOMES
                  </p>
                </div>

                <div className="flex items-center gap-3 print:hidden">
                  <button
                    onClick={() => setShowPdfViewer(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="px-5 py-2 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 text-xs font-extrabold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Print Sheet</span>
                  </button>
                </div>
              </div>

              {/* Printable Homes List (Mockup #1) */}
              <div className="divide-y divide-slate-200">
                {sheetListings.length === 0 && (
                  <p className="py-8 text-center text-xs font-medium text-slate-500">
                    Select at least one listing to build the sheet.
                  </p>
                )}
                {sheetListings.map((home) => (
                  <div
                    key={home._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      {/* Thumbnail */}
                      <div className="w-24 h-16 rounded-xl overflow-hidden relative shrink-0 bg-slate-100">
                        {home.thumbnail?.url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={fileUrl(home.thumbnail.url)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>

                      {/* Info & Specs */}
                      <div className="space-y-1">
                        <h3 className="text-sm font-extrabold text-slate-900 tracking-tight uppercase">
                          {localText(home.title)}
                        </h3>
                        <p className="text-xs text-slate-700 font-medium">
                          Ref# :{" "}
                          <span className="text-blue-900 font-semibold">
                            {home.slug}
                          </span>
                        </p>

                        {/* Specs Row with Icons */}
                        <div className="flex items-center gap-4 text-xs text-slate-700 font-medium pt-1">
                          <span className="flex items-center gap-1.5">
                            <Bed className="w-3.5 h-3.5 text-slate-600" />
                            <span>{home.bedrooms} bed</span>
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Bath className="w-3.5 h-3.5 text-slate-600" />
                            <span>{home.bathrooms} bath</span>
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Maximize2 className="w-3.5 h-3.5 text-slate-600" />
                            <span>{sqftLabel(home)}</span>
                          </span>
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-600" />
                            <span>{home.region || "\u2014"}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="text-right shrink-0">
                      <span className="text-base font-extrabold text-slate-900 tabular-nums">
                        {formatMoney(home.price, home.currency)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BULK DOWNLOAD CONFIRMATION & PROGRESS POPUPS */}
      <ConfirmationModal
        open={showDownloadConfirm}
        onClose={() => setShowDownloadConfirm(false)}
        onConfirm={handleBulkDownload}
        title="Download PDF?"
        message="You are about to download the individual PDFs for the selected listings Would you want to proceed with this?"
        confirmText="Download PDF"
        cancelText="Cancel"
      />

      <SuccessModal
        open={showDownloadProgress}
        onClose={() => setShowDownloadProgress(false)}
        title="Downloading in progress"
        message="The selected PDFs has started downloading. You will be notified when download is complete."
        buttonText="Okay"
      />

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmationModal
        open={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={() => deleteTargetId && handleDeleteListing(deleteTargetId)}
        title="Remove From Sheet?"
        message="This only removes the listing from this sheet. The listing itself stays published."
        confirmText="Remove"
        cancelText="Cancel"
      />
    </div>
  );
}

export default function PrintsheetPreviewPage() {
  return (
    <Suspense
      fallback={
        <p className="py-16 text-center text-sm font-medium text-slate-500">
          Loading\u2026
        </p>
      }
    >
      <PrintsheetPreview />
    </Suspense>
  );
}
