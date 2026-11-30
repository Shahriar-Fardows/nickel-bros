"use client";

import React, { useRef, useState } from "react";
import { FolderUp, Loader2, X } from "lucide-react";
import { ApiError, fileUrl } from "@/lib/api";
import { uploadFiles, toFileRef } from "@/lib/upload";
import { FileRef } from "@/lib/types";

interface ImageDropzoneProps {
  /** Current photos. One-photo fields pass an array of length 0 or 1. */
  value: FileRef[];
  onChange: (next: FileRef[]) => void;
  /** How many photos this field accepts. 1 makes it a replace-in-place field. */
  max?: number;
  label?: string;
  helpText?: string;
}

/**
 * Drop-or-browse photo field. Files go straight to the media library, and the
 * caller keeps the resulting `FileRef`s — the same shape the content models
 * store for `thumbnail`, `heroImage` and `gallery`.
 */
export default function ImageDropzone({
  value,
  onChange,
  max = 1,
  label = "Image",
  helpText = "Drop photos here or click to browse",
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remaining = Math.max(0, max - value.length);

  const handleFiles = async (fileList: FileList | null) => {
    const files = Array.from(fileList ?? []).slice(0, remaining || max);
    if (!files.length) return;

    setError(null);
    setUploading(true);
    try {
      const assets = await uploadFiles(files);
      const refs = assets.map((asset) => toFileRef(asset));
      // A single-photo field replaces rather than appends.
      onChange(max === 1 ? refs.slice(0, 1) : [...value, ...refs].slice(0, max));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not upload the file."
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const removeAt = (index: number) =>
    onChange(value.filter((_, i) => i !== index));

  return (
    <div className="space-y-4">
      <h3 className="text-xs font-extrabold text-slate-900">{label}</h3>

      {value.length > 0 && (
        <div className={max === 1 ? "" : "grid grid-cols-3 gap-2"}>
          {value.map((ref, index) => (
            <div
              key={`${ref.url}-${index}`}
              className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl(ref.thumbnailUrl || ref.url)}
                alt={ref.alt ?? ""}
                className={`w-full object-cover ${max === 1 ? "h-40" : "h-20"}`}
              />
              <button
                type="button"
                onClick={() => removeAt(index)}
                className="absolute right-2 top-2 rounded-full bg-slate-900/70 p-1 text-white transition hover:bg-slate-900 cursor-pointer"
                title="Remove photo"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {(max > value.length || max === 1) && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`cursor-pointer space-y-3 rounded-2xl border-2 border-dashed p-6 text-center transition ${
            dragging
              ? "border-[#fca311] bg-amber-50/60"
              : "border-slate-200/90 bg-slate-50/30 hover:bg-slate-50"
          }`}
        >
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <FolderUp className="h-5 w-5" />
            )}
          </div>
          <p className="mx-auto max-w-[200px] text-xs font-medium text-slate-500">
            {uploading ? "Uploading…" : helpText}
          </p>
          <div>
            <span className="inline-block rounded-xl bg-[#141b2d] px-5 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-slate-800">
              {value.length && max === 1 ? "Replace File" : "Choose Files"}
            </span>
          </div>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={max > 1}
        onChange={(e) => void handleFiles(e.target.files)}
        className="hidden"
      />

      {error && (
        <p role="alert" className="text-xs font-semibold text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
