"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, ChevronDown } from "lucide-react";
import { api } from "@/lib/api";
import { BannerTag, DeliveryZone, text as localText } from "@/lib/types";

/** Price buckets, in the currency the listings are stored in. */
const PRICE_RANGES = [
  { value: "0-100000", label: "$0 - $100,000" },
  { value: "100000-500000", label: "$100,000 - $500,000" },
  { value: "500000-", label: "$500,000+" },
];

export default function PrintSheetPage() {
  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedFeature, setSelectedFeature] = useState("");
  const [selectedPrice, setSelectedPrice] = useState("");

  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [bannerTags, setBannerTags] = useState<BannerTag[]>([]);

  // Regions and banner tags are managed elsewhere in the dashboard.
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api
        .list<DeliveryZone>("/calculator/admin/zones", { limit: 100 })
        .catch(() => ({ data: [] })),
      api
        .list<BannerTag>("/banner-tags", { limit: 100 })
        .catch(() => ({ data: [] })),
    ]).then(([zoneResult, tagResult]) => {
      if (cancelled) return;
      setZones(zoneResult.data ?? []);
      setBannerTags(tagResult.data ?? []);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // The preview page reads these back off the URL and filters /houses with them.
  const previewQuery = new URLSearchParams(
    Object.entries({
      region: selectedRegion,
      bannerTag: selectedFeature,
      price: selectedPrice,
    }).filter(([, value]) => value)
  ).toString();

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Print Sheet
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 font-normal mt-1 max-w-3xl">
          The newsletter format doubles as a printable marketing sheet. Sold
          listings are excluded automatically at export time — no manual
          cleanup.
        </p>
      </div>

      {/* Main Print Sheet Export Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-2xs space-y-6">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
            Print Sheet Export
          </h2>
          <p className="text-xs text-slate-500 font-normal mt-1">
            Generates a print-ready PDF of current published listings in the
            newsletter layout. Sold and archived listings are filtered out
            automatically.
          </p>
        </div>

        {/* 3 Select Filter Fields */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Region Select */}
          <div>
            <label
              htmlFor="region-select"
              className="block text-xs font-extrabold text-slate-900 mb-2"
            >
              Region
            </label>
            <div className="relative">
              <select
                id="region-select"
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full h-11 bg-white border border-slate-200 rounded-xl px-4 text-xs font-medium text-slate-700 appearance-none focus:outline-none focus:border-slate-400 cursor-pointer pr-10"
              >
                <option value="">All Regions</option>
                {zones.map((zone) => (
                  <option key={zone._id} value={zone.name}>
                    {zone.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Feature Select */}
          <div>
            <label
              htmlFor="feature-select"
              className="block text-xs font-extrabold text-slate-900 mb-2"
            >
              Feature
            </label>
            <div className="relative">
              <select
                id="feature-select"
                value={selectedFeature}
                onChange={(e) => setSelectedFeature(e.target.value)}
                className="w-full h-11 bg-white border border-slate-200 rounded-xl px-4 text-xs font-medium text-slate-700 appearance-none focus:outline-none focus:border-slate-400 cursor-pointer pr-10"
              >
                <option value="">All Features</option>
                {bannerTags.map((tag) => (
                  <option key={tag._id} value={tag._id}>
                    {localText(tag.title)}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Price Select */}
          <div>
            <label
              htmlFor="price-select"
              className="block text-xs font-extrabold text-slate-900 mb-2"
            >
              Price
            </label>
            <div className="relative">
              <select
                id="price-select"
                value={selectedPrice}
                onChange={(e) => setSelectedPrice(e.target.value)}
                className="w-full h-11 bg-white border border-slate-200 rounded-xl px-4 text-xs font-medium text-slate-700 appearance-none focus:outline-none focus:border-slate-400 cursor-pointer pr-10"
              >
                <option value="">Any Price</option>
                {PRICE_RANGES.map((range) => (
                  <option key={range.value} value={range.value}>
                    {range.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Bottom Right Proceed Action Button */}
        <div className="flex justify-end pt-4">
          <Link
            href={`/dashboard/print-sheet/preview${previewQuery ? `?${previewQuery}` : ""}`}
            className="px-6 py-3 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Proceed</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
