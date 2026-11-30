"use client";

import React from "react";
import Image from "next/image";
import ListingQrCard from "@/components/ui/ListingQrCard";

export interface PortfolioSheetData {
  id: string;
  title: string;
  subtext: string;
  client: string;
  industry: string;
  projectDates: string;
  publishedBy: string;
  /** Main photo first, then up to four secondary photos. */
  images: string[];
}

/**
 * The printable portfolio sheet.
 *
 * Rendered both as the on-screen preview and as the source for the PDF
 * capture, so the file a user downloads is the layout they were shown. Keep
 * this free of buttons and anything else that should not end up on paper.
 */
export default function PortfolioSheet({ data }: { data: PortfolioSheetData }) {
  const [main, ...rest] = data.images;
  const secondary = rest.slice(0, 4);

  return (
    <div className="space-y-6 bg-white">
      {/* Title */}
      <div>
        <span className="text-xs text-slate-400 font-normal block mb-0.5">
          Portfolio Name:
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {data.title}
        </h2>
      </div>

      {/* 5-photo grid — the left photo matches the height of the 2x2 beside it */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative h-full min-h-[240px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
          <Image src={main} alt={data.title} fill className="object-cover" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          {secondary.map((img, idx) => (
            <div
              key={idx}
              className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
            >
              <Image
                src={img}
                alt={`${data.title} photo ${idx + 2}`}
                fill
                className="object-cover"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Subtext */}
      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
        {data.subtext}
      </p>

      {/* Listing Details */}
      <div className="space-y-3 pt-6 border-t border-slate-100">
        <h3 className="text-base font-extrabold text-slate-900">
          Listing Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8 text-xs sm:text-sm">
          <div>
            <span className="text-slate-400 font-normal block mb-0.5">
              Client
            </span>
            <span className="font-bold text-slate-900">{data.client}</span>
          </div>
          <div>
            <span className="text-slate-400 font-normal block mb-0.5">
              Industry
            </span>
            <span className="font-bold text-slate-900">{data.industry}</span>
          </div>
          <div>
            <span className="text-slate-400 font-normal block mb-0.5">
              Project Date (s)
            </span>
            <span className="font-bold text-slate-900">
              {data.projectDates}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-normal block mb-0.5">
              Published By
            </span>
            <span className="font-bold text-slate-900">{data.publishedBy}</span>
          </div>
        </div>
      </div>

      {/* Contact Information */}
      <div className="pt-6 border-t border-slate-100 space-y-3">
        <h3 className="text-base font-extrabold text-slate-900">
          Contact Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600 font-normal">
          <div className="space-y-1">
            <span className="block text-slate-600 font-normal leading-snug">
              Greater Vancouver — 13035 Lilley Drive, Maple Ridge, BC
            </span>
            <span className="block font-mono text-xs font-bold tracking-tight text-[#fca311]">
              1-866-813-9430
            </span>
          </div>

          <div className="space-y-1">
            <span className="block text-slate-600 font-normal leading-snug">
              Vancouver Island — 1990 Balsam Road, Nanaimo, BC
            </span>
            <span className="block font-mono text-xs font-bold tracking-tight text-[#fca311]">
              1-866-320-2268
            </span>
          </div>

          <div className="space-y-1">
            <span className="block text-slate-600 font-normal leading-snug">
              Washington — 10405 19th Ave SE, Everett, WA
            </span>
            <span className="block font-mono text-xs font-bold tracking-tight text-[#fca311]">
              1-866-920-2767
            </span>
          </div>
        </div>
      </div>

      {/* Scan to view full listing — unique per portfolio */}
      <div className="pt-4 border-t border-slate-100">
        <ListingQrCard path={`/dashboard/industrial-portfolio/${data.id}`} />
      </div>
    </div>
  );
}
