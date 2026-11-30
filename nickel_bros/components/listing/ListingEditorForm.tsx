"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Folder, FolderUp, Loader2, Trash2, X } from "lucide-react";
import { ApiError, api, fileUrl } from "@/lib/api";
import { toFileRef, uploadFiles } from "@/lib/upload";
import {
  BannerTag,
  DeliveryZone,
  FileRef,
  text as localText,
} from "@/lib/types";

export interface ListingCustomField {
  id: string;
  label: string;
  value: string;
}

export interface ListingEditorValue {
  name: string;
  price: string;
  location: string;
  localOffice: string;
  region: string;
  bannerTagId: string;
  dimensions: string;
  squareFootage: string;
  bedrooms: string;
  bathrooms: string;
  style: string;
  floors: string;
  windows: string;
  heatType: string;
  roof: string;
  exterior: string;
  description: string;
  additionalInfo: string;
  youtubeLink: string;
  customFields: ListingCustomField[];
  gallery: FileRef[];
}

export const emptyListingValue = (): ListingEditorValue => ({
  name: "",
  price: "",
  location: "",
  localOffice: "",
  region: "",
  bannerTagId: "",
  dimensions: "",
  squareFootage: "",
  bedrooms: "",
  bathrooms: "",
  style: "",
  floors: "",
  windows: "",
  heatType: "",
  roof: "",
  exterior: "",
  description: "",
  additionalInfo: "",
  youtubeLink: "",
  customFields: [],
  gallery: [],
});

interface ListingEditorFormProps {
  value: ListingEditorValue;
  onChange: (next: ListingEditorValue) => void;
  nameError?: boolean;
}

/**
 * The two-column listing form shared by "Add New Listing" and "Edit Listing" —
 * the designs are identical apart from their headers and buttons.
 */
export default function ListingEditorForm({
  value,
  onChange,
  nameError,
}: ListingEditorFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [bannerTags, setBannerTags] = useState<BannerTag[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);

  // Region and banner-tag options are managed elsewhere in the dashboard.
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api
        .list<BannerTag>("/banner-tags", { limit: 100 })
        .catch(() => ({ data: [] })),
      api
        .list<DeliveryZone>("/calculator/admin/zones", { limit: 200 })
        .catch(() => ({ data: [] })),
    ]).then(([tagResult, zoneResult]) => {
      if (cancelled) return;
      setBannerTags(tagResult.data ?? []);
      setZones(zoneResult.data ?? []);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const set = <K extends keyof ListingEditorValue>(
    key: K,
    next: ListingEditorValue[K]
  ) => onChange({ ...value, [key]: next });

  const handleAddCustomField = () => {
    if (value.customFields.length >= 4) return;
    set("customFields", [
      ...value.customFields,
      { id: `${Date.now()}`, label: "", value: "" },
    ]);
  };

  const handleImageFileChange = async (files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (!list.length) return;

    setUploadError(null);
    setUploading(true);
    try {
      const assets = await uploadFiles(list);
      set("gallery", [...value.gallery, ...assets.map((a) => toFileRef(a))]);
    } catch (err) {
      setUploadError(
        err instanceof ApiError ? err.message : "Could not upload the photos."
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const field =
    "w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 shadow-2xs transition";
  const labelClass =
    "block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left Column: Form Fields */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          {/* Row 1: Name & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="listing-name" className={labelClass}>
                Name
              </label>
              <input
                id="listing-name"
                type="text"
                placeholder="Enter Listing Name"
                value={value.name}
                aria-invalid={Boolean(nameError)}
                onChange={(e) => set("name", e.target.value)}
                className={`${field} ${nameError ? "border-rose-400" : ""}`}
              />
              {nameError && (
                <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                  Please enter a listing name.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="listing-price" className={labelClass}>
                Price ($)
              </label>
              <input
                id="listing-price"
                type="text"
                inputMode="numeric"
                placeholder="Enter price"
                value={value.price}
                onChange={(e) => set("price", e.target.value)}
                className={field}
              />
            </div>
          </div>

          {/* Row 2: Location & Local Office */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="listing-location" className={labelClass}>
                Location
              </label>
              <input
                id="listing-location"
                type="text"
                placeholder="Enter Location"
                value={value.location}
                onChange={(e) => set("location", e.target.value)}
                className={field}
              />
            </div>

            <div>
              <label htmlFor="listing-office" className={labelClass}>
                Local Office
              </label>
              <input
                id="listing-office"
                type="text"
                placeholder="Enter Local Office"
                value={value.localOffice}
                onChange={(e) => set("localOffice", e.target.value)}
                className={field}
              />
            </div>
          </div>

          {/* Row 3: Region & Banner Tag */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="listing-region" className={labelClass}>
                Region
              </label>
              <div className="relative">
                <select
                  id="listing-region"
                  value={value.region}
                  onChange={(e) => set("region", e.target.value)}
                  className={`${field} appearance-none cursor-pointer pr-10`}
                >
                  <option value="">
                    {zones.length ? "Select Region" : "No regions yet"}
                  </option>
                  {zones.map((zone) => (
                    <option key={zone._id} value={zone.name}>
                      {zone.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label htmlFor="listing-banner" className={labelClass}>
                Banner Tag
              </label>
              <div className="relative">
                <select
                  id="listing-banner"
                  value={value.bannerTagId}
                  onChange={(e) => set("bannerTagId", e.target.value)}
                  className={`${field} appearance-none cursor-pointer pr-10`}
                >
                  <option value="">
                    {bannerTags.length ? "Select Tag" : "No banner tags yet"}
                  </option>
                  {bannerTags.map((tag) => (
                    <option key={tag._id} value={tag._id}>
                      {localText(tag.title)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Row 4: Dimensions & Square Footage */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="listing-dimensions" className={labelClass}>
                Dimensions
              </label>
              <input
                id="listing-dimensions"
                type="text"
                placeholder="Enter Dimension"
                value={value.dimensions}
                onChange={(e) => set("dimensions", e.target.value)}
                className={field}
              />
            </div>

            <div>
              <label htmlFor="listing-sqft" className={labelClass}>
                Square Footage
              </label>
              <input
                id="listing-sqft"
                type="text"
                inputMode="numeric"
                placeholder="Enter Square Footage"
                value={value.squareFootage}
                onChange={(e) => set("squareFootage", e.target.value)}
                className={field}
              />
            </div>
          </div>

          {/* Row 5: Bedrooms & Bathroom */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="listing-bedrooms" className={labelClass}>
                Bedrooms
              </label>
              <input
                id="listing-bedrooms"
                type="text"
                inputMode="numeric"
                placeholder="Enter Number"
                value={value.bedrooms}
                onChange={(e) => set("bedrooms", e.target.value)}
                className={field}
              />
            </div>

            <div>
              <label htmlFor="listing-bathrooms" className={labelClass}>
                Bathroom
              </label>
              <input
                id="listing-bathrooms"
                type="text"
                inputMode="decimal"
                placeholder="Enter Number"
                value={value.bathrooms}
                onChange={(e) => set("bathrooms", e.target.value)}
                className={field}
              />
            </div>
          </div>

          {/* Row 6: Style & Floors Type(s) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="listing-style" className={labelClass}>
                Style
              </label>
              <input
                id="listing-style"
                type="text"
                placeholder="Enter Style"
                value={value.style}
                onChange={(e) => set("style", e.target.value)}
                className={field}
              />
            </div>

            <div>
              <label htmlFor="listing-floors" className={labelClass}>
                Floors Type(s)
              </label>
              <input
                id="listing-floors"
                type="text"
                placeholder="Enter Floor Type"
                value={value.floors}
                onChange={(e) => set("floors", e.target.value)}
                className={field}
              />
            </div>
          </div>

          {/* Row 7: Windows & Heat Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="listing-windows" className={labelClass}>
                Windows
              </label>
              <input
                id="listing-windows"
                type="text"
                placeholder="Enter Window Type"
                value={value.windows}
                onChange={(e) => set("windows", e.target.value)}
                className={field}
              />
            </div>

            <div>
              <label htmlFor="listing-heat" className={labelClass}>
                Heat Type
              </label>
              <input
                id="listing-heat"
                type="text"
                placeholder="Enter Heat Type"
                value={value.heatType}
                onChange={(e) => set("heatType", e.target.value)}
                className={field}
              />
            </div>
          </div>

          {/* Row 8: Roof & Exterior */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="listing-roof" className={labelClass}>
                Roof
              </label>
              <input
                id="listing-roof"
                type="text"
                placeholder="Enter Roof Type"
                value={value.roof}
                onChange={(e) => set("roof", e.target.value)}
                className={field}
              />
            </div>

            <div>
              <label htmlFor="listing-exterior" className={labelClass}>
                Exterior
              </label>
              <input
                id="listing-exterior"
                type="text"
                placeholder="Enter Exterior Type"
                value={value.exterior}
                onChange={(e) => set("exterior", e.target.value)}
                className={field}
              />
            </div>
          </div>

          {/* Row 9: Description */}
          <div>
            <label htmlFor="listing-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="listing-description"
              rows={4}
              placeholder="Enter Listing Description"
              value={value.description}
              onChange={(e) => set("description", e.target.value)}
              className={`${field} resize-y`}
            />
          </div>

          {/* Row 10: Additional Info */}
          <div>
            <label htmlFor="listing-additional" className={labelClass}>
              Additional Info{" "}
              <span className="text-slate-500 text-[11px] font-normal lowercase">
                (if any)
              </span>
            </label>
            <textarea
              id="listing-additional"
              rows={3}
              placeholder="Enter any other additional information"
              value={value.additionalInfo}
              onChange={(e) => set("additionalInfo", e.target.value)}
              className={`${field} resize-y`}
            />
          </div>

          {/* Dynamic Custom Fields */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            {value.customFields.map((custom, index) => (
              <div key={custom.id} className="space-y-1.5">
                <input
                  type="text"
                  placeholder="Enter name of input field"
                  value={custom.label}
                  onChange={(e) =>
                    set(
                      "customFields",
                      value.customFields.map((f, i) =>
                        i === index ? { ...f, label: e.target.value } : f
                      )
                    )
                  }
                  className="block w-full bg-transparent text-xs font-bold text-slate-800 uppercase tracking-wide placeholder-slate-400 focus:outline-none"
                />
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="Enter value"
                    value={custom.value}
                    onChange={(e) =>
                      set(
                        "customFields",
                        value.customFields.map((f, i) =>
                          i === index ? { ...f, value: e.target.value } : f
                        )
                      )
                    }
                    className={`flex-1 ${field}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        "customFields",
                        value.customFields.filter((_, i) => i !== index)
                      )
                    }
                    className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                    title="Remove field"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}

            <div className="pt-2">
              <button
                type="button"
                onClick={handleAddCustomField}
                disabled={value.customFields.length >= 4}
                className="px-5 py-2.5 bg-[#1b253b] hover:bg-[#263452] disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
              >
                <span>Add Custom Field ({value.customFields.length}/4)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Media */}
      <div className="space-y-6">
        {/* Card 1: Upload Images */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Upload Images{" "}
              <span className="text-slate-500 text-xs font-normal lowercase">
                (if any)
              </span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Upload images of the listing
            </p>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            multiple
            accept="image/*"
            onChange={(e) => void handleImageFileChange(e.target.files)}
            className="hidden"
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleImageFileChange(e.dataTransfer.files);
            }}
            className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 transition duration-150 cursor-pointer space-y-3 flex flex-col items-center justify-center"
          >
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
              {uploading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <FolderUp className="w-6 h-6 stroke-[1.5]" />
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                {uploading ? "Uploading…" : "Drop photos here or click to browse"}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Drop photos, video &amp; drone footage here.
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="px-5 py-2 bg-[#1b253b] hover:bg-[#263452] text-white font-semibold text-xs rounded-xl shadow-xs transition cursor-pointer"
            >
              Choose Files
            </button>
          </div>

          {uploadError && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {uploadError}
            </p>
          )}

          <div className="pt-2">
            {value.gallery.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 mb-2">
                  Uploaded Images ({value.gallery.length}) — the first is the
                  thumbnail
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {value.gallery.map((image, index) => (
                    <div
                      key={`${image.url}-${index}`}
                      className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={fileUrl(image.thumbnailUrl || image.url)}
                        alt={image.alt ?? ""}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          set(
                            "gallery",
                            value.gallery.filter((_, i) => i !== index)
                          )
                        }
                        className="absolute top-1 right-1 bg-rose-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition duration-150 cursor-pointer"
                        title="Remove photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-6 flex flex-col items-center justify-center text-center text-slate-400">
                <Folder className="w-8 h-8 stroke-[1.5] mb-2 text-slate-300" />
                <span className="text-xs font-medium text-slate-600">
                  Uploaded assets will appear here
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Upload Video */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Upload Video{" "}
              <span className="text-slate-500 text-xs font-normal lowercase">
                (if any)
              </span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Upload video(s) of the listing
            </p>
          </div>

          <div>
            <label htmlFor="listing-video" className={labelClass}>
              Paste youtube video embedded link
            </label>
            <input
              id="listing-video"
              type="text"
              placeholder="Paste link"
              value={value.youtubeLink}
              onChange={(e) => set("youtubeLink", e.target.value)}
              className={field}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
