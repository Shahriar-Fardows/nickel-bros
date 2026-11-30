"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, Download, Loader2, X } from "lucide-react";
import { AlertIcon } from "@/components/ui/ModalPopup";
import PortfolioSheet, {
  PortfolioSheetData,
} from "@/components/PortfolioSheet";
import { downloadElementAsPdf, toFileSlug } from "@/lib/pdf";

/**
 * How the flow starts:
 * - `select`  pick the five photos, then preview, then download
 * - `preview` skip the picker and go straight to the sheet
 * - `direct`  no UI at all: build the PDF and save it
 */
export type PortfolioSheetMode = "select" | "preview" | "direct";

export interface PortfolioSheetRequest {
  mode: PortfolioSheetMode;
  data: PortfolioSheetData;
  /** Photos offered in the picker. Defaults to the sheet's own photos. */
  availableImages?: string[];
}

interface PortfolioSheetFlowProps {
  /** Set to start the flow, `null` when nothing is open. */
  request: PortfolioSheetRequest | null;
  onClose: () => void;
}

const MAX_PHOTOS = 5;

/**
 * The whole "Download Project" experience in one place: photo picker, sheet
 * preview and PDF export. Mount it once per page and drive it with `request`
 * so every screen offers the same flow and the same output.
 */
export default function PortfolioSheetFlow({
  request,
  onClose,
}: PortfolioSheetFlowProps) {
  const [tracked, setTracked] = useState<PortfolioSheetRequest | null>(null);
  const [step, setStep] = useState<PortfolioSheetMode | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [failed, setFailed] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const hiddenRef = useRef<HTMLDivElement>(null);

  // Start (or reset) the flow whenever the caller hands us a new request.
  if (request !== tracked) {
    setTracked(request);
    setStep(request ? request.mode : null);
    setSelected(request ? request.data.images.slice(0, MAX_PHOTOS) : []);
    setFailed(false);
  }

  const sheetData: PortfolioSheetData | null = request
    ? { ...request.data, images: selected.length ? selected : request.data.images }
    : null;

  const runDownload = async (node: HTMLElement | null) => {
    if (!node || !sheetData) return;
    setFailed(false);
    setIsGenerating(true);
    try {
      await downloadElementAsPdf(
        node,
        `nickel-bros-${toFileSlug(sheetData.title)}.pdf`
      );
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setIsGenerating(false);
    }
  };

  // `direct` mode: capture the off-screen sheet, save, and close.
  useEffect(() => {
    if (step !== "direct" || !request) return;
    let cancelled = false;

    const run = async () => {
      // One beat so the off-screen sheet is laid out before measuring.
      await new Promise((resolve) => setTimeout(resolve, 50));
      if (cancelled) return;
      const ok = await runDownload(hiddenRef.current);
      if (!cancelled && ok) onClose();
    };

    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, request]);

  const toggleImage = (url: string) => {
    setSelected((prev) => {
      if (prev.includes(url)) return prev.filter((u) => u !== url);
      if (prev.length >= MAX_PHOTOS) return prev;
      return [...prev, url];
    });
  };

  if (!request || !sheetData) return null;

  const pickerImages = request.availableImages ?? request.data.images;

  return (
    <>
      {/* STEP 1 — choose the five photos */}
      {step === "select" && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl space-y-6 relative border border-slate-100 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Select images to used
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Select the first image as the main image, then choose any
                  other four images. ({selected.length}/{MAX_PHOTOS} selected)
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 bg-[#e2e8f0]/70 hover:bg-[#cbd5e1] text-[#334155] font-semibold text-xs rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setStep("preview")}
                  className="px-6 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-md transition cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {pickerImages.map((imgUrl, idx) => {
                const selectedIndex = selected.indexOf(imgUrl);
                const isSelected = selectedIndex !== -1;

                return (
                  <div
                    key={idx}
                    onClick={() => toggleImage(imgUrl)}
                    className={`relative aspect-square rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 border-2 ${
                      isSelected
                        ? "border-[#fca311] ring-4 ring-[#fca311]/20 shadow-md scale-[1.01]"
                        : "border-slate-200 hover:border-slate-300 opacity-90 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={imgUrl}
                      alt={`Project photo ${idx + 1}`}
                      fill
                      className="object-cover"
                    />

                    {isSelected && (
                      <div className="absolute top-3 right-3 z-10">
                        <span className="bg-[#1e293b] text-white text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-lg shadow-md border border-slate-700/60 inline-flex items-center gap-1 tracking-wider">
                          <Check className="w-3 h-3 text-[#fca311]" />
                          {selectedIndex === 0
                            ? "MAIN IMAGE"
                            : `IMAGE ${selectedIndex + 1}`}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2 — the sheet, exactly as it will be exported */}
      {step === "preview" && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-10 max-w-5xl w-full shadow-2xl space-y-6 relative my-auto max-h-[92vh] overflow-y-auto border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <span className="text-xs font-bold text-slate-400 tracking-wider uppercase">
                NICKEL BROS | {sheetData.title}
              </span>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => runDownload(previewRef.current)}
                  disabled={isGenerating}
                  className="px-6 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-md transition cursor-pointer flex items-center gap-2 disabled:cursor-wait disabled:bg-[#fca311]/70"
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>{isGenerating ? "Preparing PDF…" : "Download"}</span>
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 bg-[#e2e8f0]/70 hover:bg-[#cbd5e1] text-[#334155] font-semibold text-xs rounded-xl transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            <div ref={previewRef}>
              <PortfolioSheet data={sheetData} />
            </div>
          </div>
        </div>
      )}

      {/* `direct` mode renders the sheet outside the viewport. It must be laid
          out for real — html2canvas cannot capture `display:none`. */}
      {step === "direct" && (
        <div
          aria-hidden
          className="pointer-events-none"
          style={{ position: "fixed", top: 0, left: "-20000px", width: "900px" }}
        >
          <div ref={hiddenRef} className="bg-white p-10">
            <PortfolioSheet data={sheetData} />
          </div>
        </div>
      )}

      {/* Progress / failure toast, shared by every mode */}
      {(isGenerating || failed) && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[60] animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          {failed ? (
            <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-white px-4 py-3 shadow-lg">
              <AlertIcon size="sm" />
              <span className="text-xs font-semibold text-rose-700">
                Could not build the PDF. Please try again.
              </span>
              <button
                onClick={() => setFailed(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#fca311]" />
              <span className="text-xs font-semibold text-slate-700">
                Preparing PDF…
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
}
