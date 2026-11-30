"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { Download, Loader2, Printer } from "lucide-react";
import { api, ApiError, fileUrl } from "@/lib/api";
import { House, formatMoney, text as localText } from "@/lib/types";
import { downloadElementAsPdf, toFileSlug } from "@/lib/pdf";

export default function PrintSheetPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = (params?.id as string) || "";

  const [listing, setListing] = useState<House | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // The sheet itself \u2014 captured as-is so the PDF matches what is on screen.
  const sheetRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState(false);

  useEffect(() => {
    if (!listingId) return;
    let cancelled = false;

    api
      .get<House>(`/houses/${listingId}`)
      .then((house) => {
        if (cancelled) return;
        setListing(house);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiError ? err.message : "Could not load the listing."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listingId]);

  const listingName = listing ? localText(listing.title) : "";

  const handleDownloadPdf = useCallback(async () => {
    if (!sheetRef.current) return;
    setPdfError(false);
    setIsGeneratingPdf(true);
    try {
      await downloadElementAsPdf(
        sheetRef.current,
        `nickel-bros-${toFileSlug(listingName)}.pdf`
      );
    } catch {
      setPdfError(true);
    } finally {
      setIsGeneratingPdf(false);
    }
  }, [listingName]);

  // Opened from the listing table's "Download PDF" action, which links here
  // with ?download=1 so the file is produced without a second click.
  useEffect(() => {
    if (!listing) return;
    if (new URLSearchParams(window.location.search).get("download") !== "1") {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) handleDownloadPdf();
    }, 100);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [handleDownloadPdf, listing]);

  const handlePrint = () => {
    window.print();
  };

  const handleClose = () => {
    router.back();
  };

  if (loading) {
    return (
      <p className="py-16 text-center text-sm font-medium text-slate-500">
        Loading the listing\u2026
      </p>
    );
  }

  if (!listing) {
    return (
      <p className="py-16 text-center text-sm font-semibold text-rose-600">
        {loadError ?? "That listing could not be found."}
      </p>
    );
  }

  // Five slots: one large photo on the left, a 2x2 grid on the right. Missing
  // slots stay empty rather than repeating the cover photo.
  const photos = listing.gallery?.length
    ? listing.gallery
    : listing.thumbnail
      ? [listing.thumbnail]
      : [];
  const gallery = Array.from({ length: 5 }, (_, i) => photos[i]);

  const locationLabel = [
    listing.currentLocation?.city,
    listing.currentLocation?.province,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans p-6 sm:p-10 max-w-[1200px] mx-auto space-y-8 print:p-0 print:m-0 print:max-w-none">
      {/* Top Header Controls (Hidden on print) */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-6 print:hidden">
        <div className="relative h-12 w-48">
          <Image
            src="/login_Page_assisest/logo.png"
            alt="Nickel Bros Logo"
            width={200}
            height={60}
            className="h-10 w-auto object-contain"
            priority
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            className="px-6 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-sm rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer disabled:cursor-wait disabled:bg-[#fca311]/70"
          >
            {isGeneratingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{isGeneratingPdf ? "Preparing PDF…" : "Download PDF"}</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm rounded-xl transition flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>
          <button
            onClick={handleClose}
            className="px-5 py-2.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-700 font-semibold text-sm rounded-xl transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {pdfError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 print:hidden"
        >
          Could not build the PDF. Check that every photo has loaded, then try
          again.
        </p>
      )}

      {/* Printable Sheet Wrapper */}
      <div ref={sheetRef} className="space-y-8">
        {/* Printable Logo (Shown only on print) */}
        <div className="hidden print:block mb-6">
          <Image
            src="/login_Page_assisest/logo.png"
            alt="Nickel Bros Logo"
            width={180}
            height={50}
            className="h-10 w-auto object-contain"
          />
        </div>

        {/* Listing Title & Price Row */}
        <div className="flex items-end justify-between border-b border-slate-200 pb-4">
          <div>
            <span className="text-xs font-semibold text-slate-400 block mb-1">
              Listing Name:
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {listingName}
            </h1>
          </div>

          <div className="text-right">
            <span className="text-xs font-semibold text-slate-400 block mb-1">
              Listing Price:
            </span>
            <span className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              {formatMoney(listing.price, listing.currency)}
            </span>
          </div>
        </div>

        {/* Gallery Grid (Matching Screenshot Image 3) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left Large Photo */}
          <div className="relative aspect-4/3 md:aspect-auto md:h-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[380px]">
            {gallery[0] ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fileUrl(gallery[0]!.url)}
                alt={listingName}
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>

          {/* Right 2x2 Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="relative aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {gallery[1] ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(gallery[1]!.url)}
                  alt="Listing view 2"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <div className="relative aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {gallery[2] ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(gallery[2]!.url)}
                  alt="Listing view 3"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <div className="relative aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {gallery[3] ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(gallery[3]!.url)}
                  alt="Listing view 4"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <div className="relative aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {gallery[4] ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(gallery[4]!.url)}
                  alt="Listing view 5"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
          </div>
        </div>

        {/* Listing Details Section */}
        <div className="space-y-4 pt-2">
          <h2 className="text-xl font-extrabold text-slate-900">
            Listing Details
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-3 text-sm">
            {/* Pair 1 */}
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Location:</span>
              <span className="font-bold text-slate-900">{locationLabel || "\u2014"}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Bathrooms:</span>
              <span className="font-bold text-slate-900">{listing.bathrooms || "\u2014"}</span>
            </div>

            {/* Pair 2 */}
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Region:</span>
              <span className="font-bold text-slate-900">{listing.region || "\u2014"}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Style:</span>
              <span className="font-bold text-slate-900">{listing.specs?.style || "\u2014"}</span>
            </div>

            {/* Pair 3 */}
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Local Office:</span>
              <span className="font-bold text-slate-900">{listing.localOffice || "\u2014"}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Floors:</span>
              <span className="font-bold text-slate-900">{listing.specs?.floors || "\u2014"}</span>
            </div>

            {/* Pair 4 */}
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Square Footage:</span>
              <span className="font-bold text-slate-900">{listing.squareFeet ? `${listing.squareFeet.toLocaleString()} sq.ft` : "\u2014"}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Windows:</span>
              <span className="font-bold text-slate-900">{listing.specs?.windows || "\u2014"}</span>
            </div>

            {/* Pair 5 */}
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Dimensions:</span>
              <span className="font-bold text-slate-900">{listing.specs?.dimensions || "\u2014"}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Heat Type:</span>
              <span className="font-bold text-slate-900">{listing.specs?.heatType || "\u2014"}</span>
            </div>

            {/* Pair 6 */}
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Bedrooms:</span>
              <span className="font-bold text-slate-900">{listing.bedrooms || "\u2014"}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Roof:</span>
              <span className="font-bold text-slate-900">{listing.specs?.roof || "\u2014"}</span>
            </div>

            {/* Pair 7 */}
            <div className="flex justify-between items-center py-2 border-b border-slate-100 md:col-start-2">
              <span className="text-slate-400 font-medium">Exterior:</span>
              <span className="font-bold text-slate-900">{listing.specs?.exterior || "\u2014"}</span>
            </div>
          </div>
        </div>

        {/* Contact Information Section (Matching Image 3 Bottom) */}
        <div className="space-y-4 pt-4 border-t border-slate-200">
          <h2 className="text-xl font-extrabold text-slate-900">
            Contact Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm">
            {/* Greater Vancouver */}
            <div className="space-y-1">
              <p className="font-bold text-slate-800">
                Greater Vancouver —{" "}
                <span className="font-normal text-slate-600">
                  13035 Lilley Drive, Maple Ridge, BC
                </span>
              </p>
              <p className="font-bold text-[#fca311] text-base">
                1-866-813-9430
              </p>
            </div>

            {/* Vancouver Island */}
            <div className="space-y-1">
              <p className="font-bold text-slate-800">
                Vancouver Island —{" "}
                <span className="font-normal text-slate-600">
                  1990 Balsam Road, Nanaimo, BC
                </span>
              </p>
              <p className="font-bold text-[#fca311] text-base">
                1-866-320-2268
              </p>
            </div>

            {/* Washington */}
            <div className="space-y-1">
              <p className="font-bold text-slate-800">
                Washington —{" "}
                <span className="font-normal text-slate-600">
                  10405 19th Ave SE, Everett, WA
                </span>
              </p>
              <p className="font-bold text-[#fca311] text-base">
                1-866-920-2767
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
