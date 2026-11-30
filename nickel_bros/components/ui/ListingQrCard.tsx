"use client";

import React from "react";
import { QRCodeSVG } from "qrcode.react";

interface ListingQrCardProps {
  /**
   * App-relative path of the listing this sheet belongs to, e.g.
   * `/dashboard/industrial-portfolio/7`. Resolved against the current origin
   * so every listing encodes a different, scannable URL.
   */
  path: string;
  caption?: string;
  className?: string;
}

/**
 * The "scan to view full listing" block printed at the bottom of a portfolio
 * sheet. Rendered as SVG so it stays sharp at any print resolution.
 *
 * Only ever mounted inside an already-open sheet (i.e. after a user
 * interaction), so reading `window` here cannot cause a hydration mismatch.
 */
export default function ListingQrCard({
  path,
  caption = "Scan this to view full listing information",
  className = "",
}: ListingQrCardProps) {
  const url =
    typeof window === "undefined"
      ? path
      : new URL(path, window.location.origin).toString();

  return (
    <div
      className={`flex max-w-[280px] items-center gap-3.5 rounded-2xl border border-blue-100/90 bg-[#eef2fc] p-3.5 ${className}`}
    >
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-xs">
        <QRCodeSVG
          value={url}
          size={52}
          className="shrink-0 w-full h-full"
          level="M"
          bgColor="#FFFFFF"
          fgColor="#0F172A"
          marginSize={0}
          title={caption}
        />
      </div>
      <p className="text-xs font-bold leading-snug text-slate-900">
        {caption}
      </p>
    </div>
  );
}
