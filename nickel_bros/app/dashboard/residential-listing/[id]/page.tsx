"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FileText,
  Printer,
  Edit3,
  ExternalLink,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError, fileUrl } from "@/lib/api";
import {
  BannerTag,
  House,
  formatMoney,
  text as localText,
} from "@/lib/types";

export default function ListingDetailsPage() {
  const params = useParams();
  const listingId = (params?.id as string) || "";

  const [listing, setListing] = useState<House | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Image Lightbox State
  const [activeImageIndex, setActiveImageIndex] = useState<number | null>(null);

  // Purchase Offer Form Modal State
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerName, setOfferName] = useState("");
  const [offerEmail, setOfferEmail] = useState("");
  const [offerAmount, setOfferAmount] = useState("");
  const [offerNotes, setOfferNotes] = useState("");
  const [offerSending, setOfferSending] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [offerSent, setOfferSent] = useState(false);

  useEffect(() => {
    if (!listingId) return;
    let cancelled = false;

    api
      .get<House>(`/houses/${listingId}`)
      .then((house) => {
        if (cancelled) return;
        setListing(house);
        setOfferAmount(house.price ? String(house.price) : "");
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError ? err.message : "Could not load the listing."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listingId]);

  if (loading) {
    return (
      <p className="py-16 text-center text-sm font-medium text-slate-500">
        Loading the listing\u2026
      </p>
    );
  }

  if (!listing) {
    return (
      <div className="space-y-4 py-16 text-center">
        <p className="text-sm font-semibold text-rose-600">
          {error ?? "That listing could not be found."}
        </p>
        <Link
          href="/dashboard/residential-listing"
          className="text-sm font-semibold text-slate-900 underline underline-offset-4"
        >
          Back to Residential Listings
        </Link>
      </div>
    );
  }

  const gallery = listing.gallery?.length
    ? listing.gallery
    : listing.thumbnail
      ? [listing.thumbnail]
      : [];

  const bannerTagLabel =
    typeof listing.bannerTag === "object" && listing.bannerTag
      ? localText((listing.bannerTag as BannerTag).title)
      : "";

  const locationLabel = [
    listing.currentLocation?.city,
    listing.currentLocation?.province,
  ]
    .filter(Boolean)
    .join(", ");

  const statusLabel =
    listing.houseStatus === "sold"
      ? "Sold"
      : listing.status === "published"
        ? "Published"
        : listing.status === "archived"
          ? "Archived"
          : "Draft";

  const handleSendOffer = async () => {
    if (!offerName.trim() || !offerEmail.trim()) {
      setOfferError("A buyer name and email are needed to record the offer.");
      return;
    }

    setOfferSending(true);
    setOfferError(null);
    try {
      await api.post("/leads", {
        type: "house_inquiry",
        division: "residential",
        name: offerName.trim(),
        email: offerEmail.trim(),
        house: listing._id,
        message: [
          `Purchase offer for ${localText(listing.title)}.`,
          offerAmount ? `Offer amount: ${offerAmount}` : "",
          offerNotes.trim(),
        ]
          .filter(Boolean)
          .join("\n"),
        source: "dashboard",
      });
      setOfferSent(true);
      setShowOfferModal(false);
      setOfferName("");
      setOfferEmail("");
      setOfferNotes("");
    } catch (err) {
      setOfferError(
        err instanceof ApiError ? err.message : "Could not record the offer."
      );
    } finally {
      setOfferSending(false);
    }
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-slate-400 font-medium">
        <Link
          href="/dashboard/residential-listing"
          className="hover:text-slate-600 transition-colors"
        >
          Residential Listing
        </Link>
        <span>&gt;</span>
        <span className="text-[#fca311] font-semibold">Listing Details</span>
      </nav>

      {/* Header & Top Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {localText(listing.title)}
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-1.5">
            <span className="text-sm font-bold text-slate-700">
              Price:{" "}
              <span className="text-slate-900">
                {formatMoney(listing.price, listing.currency)}
              </span>
            </span>

            {/* Published Status Pill */}
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              {statusLabel}
            </span>

            {/* Banner Tag Pill */}
            {bannerTagLabel && (
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold text-rose-500 bg-rose-50 border border-rose-100">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                {bannerTagLabel}
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Purchase Offer Form Button */}
          <button
            onClick={() => setShowOfferModal(true)}
            className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50 transition flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Purchase Offer Form</span>
          </button>

          {/* Print Listing Button */}
          <Link
            href={`/dashboard/residential-listing/print/${listing._id}`}
            className="px-4 py-2.5 bg-indigo-50 border border-indigo-100 text-indigo-700 font-semibold text-xs rounded-xl hover:bg-indigo-100 transition flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <Printer className="w-4 h-4 text-indigo-600" />
            <span>Print Listing</span>
          </Link>

          {/* Edit Listing Details Button */}
          <Link
            href={`/dashboard/residential-listing/edit-listing/${listing._id}`}
            className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-md transition duration-200 flex items-center gap-2 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit Listing Details</span>
          </Link>
        </div>
      </div>

      {/* 2-Column Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (Span 2): Specs, Description & Additional Note */}
        <div className="lg:col-span-2 space-y-6">
          {/* Listing Details Table Card */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
            <h2 className="text-base font-extrabold text-slate-900">
              Listing Details
            </h2>

            {/* 2-Column Key Value Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-12 text-sm">
              {/* Pair 1 */}
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Location:</span>
                <span className="font-bold text-slate-900 text-right">{locationLabel || "\u2014"}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Style:</span>
                <span className="font-bold text-slate-900 text-right">{listing.specs?.style || "\u2014"}</span>
              </div>

              {/* Pair 2 */}
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Local Office:</span>
                <span className="font-bold text-slate-900 text-right">{listing.localOffice || "\u2014"}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Floors:</span>
                <span className="font-bold text-slate-900 text-right">{listing.specs?.floors || "\u2014"}</span>
              </div>

              {/* Pair 3 */}
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Region:</span>
                <span className="font-bold text-slate-900 text-right">{listing.region || "\u2014"}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Windows:</span>
                <span className="font-bold text-slate-900 text-right">{listing.specs?.windows || "\u2014"}</span>
              </div>

              {/* Pair 4 */}
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Square Footage:</span>
                <span className="font-bold text-slate-900 text-right">{listing.squareFeet ? `${listing.squareFeet.toLocaleString()} sq.ft` : "\u2014"}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Heat Type:</span>
                <span className="font-bold text-slate-900 text-right">{listing.specs?.heatType || "\u2014"}</span>
              </div>

              {/* Pair 5 */}
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Dimensions:</span>
                <span className="font-bold text-slate-900 text-right">{listing.specs?.dimensions || "\u2014"}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Roof:</span>
                <span className="font-bold text-slate-900 text-right">{listing.specs?.roof || "\u2014"}</span>
              </div>

              {/* Pair 6 */}
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Bedrooms:</span>
                <span className="font-bold text-slate-900 text-right">{listing.bedrooms}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Exterior:</span>
                <span className="font-bold text-slate-900 text-right">{listing.specs?.exterior || "\u2014"}</span>
              </div>

              {/* Pair 7 */}
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Bathrooms:</span>
                <span className="font-bold text-slate-900 text-right">{listing.bathrooms}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600 font-semibold">Banner Tag:</span>
                {bannerTagLabel ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                    {bannerTagLabel}
                  </span>
                ) : (
                  <span className="font-bold text-slate-900">\u2014</span>
                )}
              </div>
            </div>
          </div>

          {/* Listing Description Card */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">
              Listing Description
            </h2>
            <div className="text-sm text-slate-800 leading-relaxed space-y-3 whitespace-pre-line font-medium">
              {localText(listing.description)}
            </div>
          </div>

          {/* Additional Note Card */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900">
              Additional Note
            </h2>
            <p className="text-sm text-slate-800 leading-relaxed font-medium">
              {localText(listing.additionalInfo)}
            </p>
          </div>
        </div>

        {/* Right Column (Span 1): Media (Images & Videos) */}
        <div className="space-y-6">
          {/* Card 1: Listing Images */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Listing Images</h3>
              <p className="text-sm text-slate-600 mt-0.5 font-medium">
                Click on images to view in full size
              </p>
            </div>

            {/* 2x3 Image Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              {gallery.length === 0 && (
                <p className="col-span-2 py-8 text-center text-xs font-medium text-slate-500">
                  No photos uploaded for this listing yet.
                </p>
              )}
              {gallery.map((image, index) => (
                <div
                  key={index}
                  onClick={() => setActiveImageIndex(index)}
                  className="relative aspect-4/3 rounded-xl overflow-hidden border border-slate-200 group cursor-pointer bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={fileUrl(image.thumbnailUrl || image.url)}
                    alt={image.alt ?? ""}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/20 transition-colors duration-200 flex items-center justify-center">
                    <span className="text-white text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/60 px-2 py-1 rounded-md">
                      View
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Listing Videos */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Listing Videos</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click on link to view video
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Video link
              </label>
              <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-xs text-slate-600 truncate pr-2">
                  {listing.videoUrl || "No video link added"}
                </span>
                <a
                  href={listing.videoUrl || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-700 hover:text-indigo-600 transition shrink-0"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {activeImageIndex !== null && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <button
            onClick={() => setActiveImageIndex(null)}
            className="absolute top-6 right-6 text-white/80 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>

          <button
            onClick={() =>
              setActiveImageIndex((prev) =>
                prev !== null
                  ? (prev - 1 + gallery.length) % gallery.length
                  : 0
              )
            }
            className="absolute left-6 text-white/80 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div className="relative max-w-4xl max-h-[80vh] w-full h-[60vh] rounded-2xl overflow-hidden shadow-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fileUrl(gallery[activeImageIndex]?.url)}
              alt={gallery[activeImageIndex]?.alt ?? ""}
              className="h-full w-full object-contain"
            />
          </div>

          <button
            onClick={() =>
              setActiveImageIndex((prev) =>
                prev !== null
                  ? (prev + 1) % gallery.length
                  : 0
              )
            }
            className="absolute right-6 text-white/80 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}

      {/* Purchase Offer Form Modal */}
      {showOfferModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full space-y-4 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setShowOfferModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Purchase Offer Form
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Generate or send official purchase offer for{" "}
                <span className="font-bold text-slate-800">
                  {localText(listing.title)}
                </span>
                .
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label
                  htmlFor="offer-name"
                  className="block text-xs font-bold text-slate-800 uppercase mb-1"
                >
                  Buyer Full Name
                </label>
                <input
                  id="offer-name"
                  type="text"
                  placeholder="Enter buyer name"
                  value={offerName}
                  onChange={(e) => setOfferName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="offer-email"
                  className="block text-xs font-bold text-slate-800 uppercase mb-1"
                >
                  Buyer Email
                </label>
                <input
                  id="offer-email"
                  type="email"
                  placeholder="buyer@example.com"
                  value={offerEmail}
                  onChange={(e) => setOfferEmail(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="offer-amount"
                  className="block text-xs font-bold text-slate-800 uppercase mb-1"
                >
                  Offer Amount ($)
                </label>
                <input
                  id="offer-amount"
                  type="text"
                  inputMode="numeric"
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="offer-notes"
                  className="block text-xs font-bold text-slate-800 uppercase mb-1"
                >
                  Notes / Terms
                </label>
                <textarea
                  id="offer-notes"
                  rows={3}
                  placeholder="Subject to site inspection & transport check"
                  value={offerNotes}
                  onChange={(e) => setOfferNotes(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              {offerError && (
                <p role="alert" className="text-xs font-semibold text-rose-600">
                  {offerError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setShowOfferModal(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSendOffer}
                className="px-5 py-2 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 text-xs font-bold rounded-xl shadow-sm cursor-pointer"
              >
                {offerSending ? "Recording\u2026" : "Record Offer"}
              </button>
            </div>
          </div>
        </div>
      )}

      <SuccessModal
        open={offerSent}
        onClose={() => setOfferSent(false)}
        title="Offer Recorded Successfully!"
        message="The purchase offer was saved as a lead and now shows under All Activities."
        buttonText="Okay"
      />
    </div>
  );
}
