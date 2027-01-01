"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Edit3,
  FolderUp,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import RichTextEditor from "@/components/museum/RichTextEditor";
import { api, ApiError, fileUrl } from "@/lib/api";
import { toFileRef, uploadFiles } from "@/lib/upload";
import { BannerTag, Client, FileRef, text as localText } from "@/lib/types";

export interface ProjectCustomField {
  id: string;
  label: string;
  value: string;
}

export interface ProjectEditorValue {
  title: string;
  subtext: string;
  description: string;
  benefits: string;
  /** The two cards on the project page: what was hard, what was done. */
  challenge: string;
  solution: string;
  sector: string;
  expertise: string;
  /** The designs label the client "Region"; the API field is `client`. */
  client: string;
  bannerTagId: string;
  additionalInfo: string;
  youtubeLink: string;
  year: string;
  customFields: ProjectCustomField[];
  featuredImage: FileRef[];
  gallery: FileRef[];
}

export const emptyProjectValue = (): ProjectEditorValue => ({
  title: "",
  subtext: "",
  description: "",
  benefits: "",
  challenge: "",
  solution: "",
  sector: "",
  expertise: "",
  client: "",
  bannerTagId: "",
  additionalInfo: "",
  youtubeLink: "",
  year: "",
  customFields: [],
  featuredImage: [],
  gallery: [],
});

interface ProjectEditorFormProps {
  value: ProjectEditorValue;
  onChange: (next: ProjectEditorValue) => void;
  titleError?: boolean;
}

const field =
  "w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 shadow-2xs transition";
const labelClass =
  "block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2";

/**
 * The two-column authoring screen shared by "Add New Portfolio" and "Edit
 * Portfolio" — identical in the designs apart from their headers and buttons.
 */
export default function ProjectEditorForm({
  value,
  onChange,
  titleError,
}: ProjectEditorFormProps) {
  const featuredInputRef = useRef<HTMLInputElement>(null);
  const imagesInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState<"featured" | "gallery" | null>(
    null
  );
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [bannerTags, setBannerTags] = useState<BannerTag[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  // Custom Field Modal State
  const [showAddCustomModal, setShowAddCustomModal] = useState(false);
  const [editingCustomField, setEditingCustomField] =
    useState<ProjectCustomField | null>(null);
  const [modalLabel, setModalLabel] = useState("");
  const [modalValue, setModalValue] = useState("");

  // Client and banner-tag options are managed elsewhere in the dashboard.
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api
        .list<BannerTag>("/banner-tags", { limit: 100 })
        .catch(() => ({ data: [] })),
      api.list<Client>("/clients", { limit: 100 }).catch(() => ({ data: [] })),
    ]).then(([tagResult, clientResult]) => {
      if (cancelled) return;
      setBannerTags(tagResult.data ?? []);
      setClients(clientResult.data ?? []);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const set = <K extends keyof ProjectEditorValue>(
    key: K,
    next: ProjectEditorValue[K]
  ) => onChange({ ...value, [key]: next });

  const upload = async (
    files: FileList | null,
    target: "featured" | "gallery"
  ) => {
    const list = Array.from(files ?? []);
    if (!list.length) return;

    setUploadError(null);
    setUploading(target);
    try {
      const assets = await uploadFiles(list);
      const refs = assets.map((asset) => toFileRef(asset));
      if (target === "featured") set("featuredImage", refs.slice(0, 1));
      else set("gallery", [...value.gallery, ...refs]);
    } catch (err) {
      setUploadError(
        err instanceof ApiError ? err.message : "Could not upload the photos."
      );
    } finally {
      setUploading(null);
      if (featuredInputRef.current) featuredInputRef.current.value = "";
      if (imagesInputRef.current) imagesInputRef.current.value = "";
    }
  };

  const handleConfirmAddCustomField = () => {
    if (value.customFields.length < 4 && (modalLabel.trim() || modalValue.trim())) {
      set("customFields", [
        ...value.customFields,
        {
          id: Date.now().toString(),
          label: modalLabel || "Custom Label",
          value: modalValue || "",
        },
      ]);
    }
    setShowAddCustomModal(false);
  };

  const handleConfirmEditCustomField = () => {
    if (editingCustomField) {
      set(
        "customFields",
        value.customFields.map((f) =>
          f.id === editingCustomField.id
            ? { ...f, label: modalLabel, value: modalValue }
            : f
        )
      );
      setEditingCustomField(null);
    }
  };

  const featured = value.featuredImage[0];

  return (
    <>
      {/* 2-Column Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Form Fields */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-6">
            {/* Title */}
            <div>
              <label htmlFor="project-title" className={labelClass}>
                Title
              </label>
              <input
                id="project-title"
                type="text"
                placeholder="Enter Portfolio Title"
                value={value.title}
                aria-invalid={Boolean(titleError)}
                onChange={(e) => set("title", e.target.value)}
                className={`${field} ${titleError ? "border-rose-400" : ""}`}
              />
              {titleError && (
                <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                  Please enter a portfolio title.
                </p>
              )}
            </div>

            {/* Subtext */}
            <div>
              <label htmlFor="project-subtext" className={labelClass}>
                Subtext
              </label>
              <input
                id="project-subtext"
                type="text"
                placeholder="Start Typing"
                value={value.subtext}
                onChange={(e) => set("subtext", e.target.value)}
                className={field}
              />
            </div>

            {/* Project Description */}
            <div>
              <span className={labelClass}>Project Description</span>
              <RichTextEditor
                value={value.description}
                onChange={(html) => set("description", html)}
              />
            </div>

            {/* Benefits */}
            <div>
              <span className={labelClass}>Benefits</span>
              <RichTextEditor
                value={value.benefits}
                onChange={(html) => set("benefits", html)}
              />
            </div>

            {/*
              The pair the project page draws as two cards, side by
              side. They had nowhere to be written until that page
              existed, so a project could only get them from a script.
            */}
            <div>
              <span className={labelClass}>The Challenge</span>
              <RichTextEditor
                value={value.challenge}
                onChange={(html) => set("challenge", html)}
              />
            </div>

            <div>
              <span className={labelClass}>The Solution</span>
              <RichTextEditor
                value={value.solution}
                onChange={(html) => set("solution", html)}
              />
            </div>

            {/* Sector & Expertise Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="project-sector" className={labelClass}>
                  Sector
                </label>
                <input
                  id="project-sector"
                  type="text"
                  placeholder="Enter Sector"
                  value={value.sector}
                  onChange={(e) => set("sector", e.target.value)}
                  className={field}
                />
              </div>

              <div>
                <label htmlFor="project-expertise" className={labelClass}>
                  Expertise
                </label>
                <input
                  id="project-expertise"
                  type="text"
                  placeholder="Enter Expertise"
                  value={value.expertise}
                  onChange={(e) => set("expertise", e.target.value)}
                  className={field}
                />
              </div>
            </div>

            {/* Region & Banner Tag Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="project-region" className={labelClass}>
                  Region
                </label>
                <div className="relative">
                  <input
                    id="project-region"
                    type="text"
                    list="project-client-options"
                    placeholder="Enter Region"
                    value={value.client}
                    onChange={(e) => set("client", e.target.value)}
                    className={field}
                  />
                  <datalist id="project-client-options">
                    {clients.map((client) => (
                      <option key={client._id} value={client.name} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label htmlFor="project-banner" className={labelClass}>
                  Banner Tag
                </label>
                <div className="relative">
                  <select
                    id="project-banner"
                    value={value.bannerTagId}
                    onChange={(e) => set("bannerTagId", e.target.value)}
                    className={`${field} appearance-none cursor-pointer pr-10`}
                  >
                    <option value="">
                      {bannerTags.length
                        ? "Select Banner Tag"
                        : "No banner tags yet"}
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

            {/* Project Year */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="project-year" className={labelClass}>
                  Project Year
                </label>
                <input
                  id="project-year"
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 2018"
                  value={value.year}
                  onChange={(e) => set("year", e.target.value)}
                  className={field}
                />
              </div>
            </div>

            {/* Additional Info */}
            <div>
              <label htmlFor="project-additional" className={labelClass}>
                Additional Info{" "}
                <span className="text-slate-500 text-[11px] font-normal lowercase">
                  (if any)
                </span>
              </label>
              <textarea
                id="project-additional"
                rows={3}
                placeholder="Enter any other additional information"
                value={value.additionalInfo}
                onChange={(e) => set("additionalInfo", e.target.value)}
                className={`${field} resize-y`}
              />
            </div>

            {/* Custom Fields List */}
            {value.customFields.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  Custom Fields ({value.customFields.length})
                </h3>
                {value.customFields.map((custom) => (
                  <div
                    key={custom.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        {custom.label}
                      </span>
                      <span className="block truncate text-xs font-medium text-slate-800">
                        {custom.value || "—"}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCustomField(custom);
                          setModalLabel(custom.label);
                          setModalValue(custom.value);
                        }}
                        className="p-1.5 text-slate-500 hover:text-slate-900 rounded transition cursor-pointer"
                        title="Edit field"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          set(
                            "customFields",
                            value.customFields.filter((f) => f.id !== custom.id)
                          )
                        }
                        className="p-1.5 text-rose-400 hover:text-rose-600 rounded transition cursor-pointer"
                        title="Remove field"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  if (value.customFields.length >= 4) return;
                  setModalLabel("");
                  setModalValue("");
                  setShowAddCustomModal(true);
                }}
                disabled={value.customFields.length >= 4}
                className="px-5 py-2.5 bg-[#1b253b] hover:bg-[#263452] disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Custom Field ({value.customFields.length}/4)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Media */}
        <div className="space-y-6">
          {/* Featured Image */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Featured Image</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                The cover shown on the portfolio card and sheet
              </p>
            </div>

            <input
              ref={featuredInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void upload(e.target.files, "featured")}
              className="hidden"
            />

            {featured ? (
              <div className="relative aspect-4/3 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fileUrl(featured.thumbnailUrl || featured.url)}
                  alt={featured.alt ?? ""}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => set("featuredImage", [])}
                  className="absolute right-2 top-2 rounded-full bg-slate-900/70 p-1 text-white transition hover:bg-slate-900 cursor-pointer"
                  title="Remove photo"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : null}

            <div
              onClick={() => featuredInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void upload(e.dataTransfer.files, "featured");
              }}
              className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 transition duration-150 cursor-pointer space-y-3 flex flex-col items-center justify-center"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
                {uploading === "featured" ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <FolderUp className="w-6 h-6 stroke-[1.5]" />
                )}
              </div>
              <p className="text-xs font-bold text-slate-800">
                {uploading === "featured"
                  ? "Uploading…"
                  : "Drop a photo here or click to browse"}
              </p>
              <span className="px-5 py-2 bg-[#1b253b] text-white font-semibold text-xs rounded-xl shadow-xs">
                {featured ? "Replace File" : "Choose File"}
              </span>
            </div>
          </div>

          {/* Gallery */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Upload Images</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Every photo the portfolio sheet can offer
              </p>
            </div>

            <input
              ref={imagesInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => void upload(e.target.files, "gallery")}
              className="hidden"
            />

            <div
              onClick={() => imagesInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void upload(e.dataTransfer.files, "gallery");
              }}
              className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 transition duration-150 cursor-pointer space-y-3 flex flex-col items-center justify-center"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
                {uploading === "gallery" ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <FolderUp className="w-6 h-6 stroke-[1.5]" />
                )}
              </div>
              <p className="text-xs font-bold text-slate-800">
                {uploading === "gallery"
                  ? "Uploading…"
                  : "Drop photos here or click to browse"}
              </p>
              <span className="px-5 py-2 bg-[#1b253b] text-white font-semibold text-xs rounded-xl shadow-xs">
                Choose Files
              </span>
            </div>

            {value.gallery.length > 0 && (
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
                      className="absolute top-1 right-1 bg-rose-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition cursor-pointer"
                      title="Remove photo"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {uploadError && (
              <p role="alert" className="text-xs font-semibold text-rose-600">
                {uploadError}
              </p>
            )}
          </div>

          {/* Video */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Upload Video</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Upload video(s) of the project
              </p>
            </div>

            <div>
              <label htmlFor="project-video" className={labelClass}>
                Paste youtube video embedded link
              </label>
              <input
                id="project-video"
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

      {/* ADD / EDIT CUSTOM FIELD MODAL */}
      {(showAddCustomModal || editingCustomField) && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full space-y-5 shadow-2xl border border-slate-100">
            <h3 className="text-xl font-extrabold text-slate-900">
              {editingCustomField ? "Edit Custom Field" : "Add Custom Field"}
            </h3>

            <div>
              <label htmlFor="custom-label" className={labelClass}>
                Field Name
              </label>
              <input
                id="custom-label"
                type="text"
                placeholder="Enter value"
                value={modalLabel}
                onChange={(e) => setModalLabel(e.target.value)}
                className={field}
              />
            </div>

            <div>
              <label htmlFor="custom-value" className={labelClass}>
                Field Value
              </label>
              <input
                id="custom-value"
                type="text"
                placeholder="Enter value"
                value={modalValue}
                onChange={(e) => setModalValue(e.target.value)}
                className={field}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowAddCustomModal(false);
                  setEditingCustomField(null);
                }}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={
                  editingCustomField
                    ? handleConfirmEditCustomField
                    : handleConfirmAddCustomField
                }
                className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
              >
                {editingCustomField ? "Save Field" : "Add Field"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
