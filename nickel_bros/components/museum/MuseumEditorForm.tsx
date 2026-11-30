"use client";

import React, { useEffect, useState } from "react";
import RichTextEditor from "./RichTextEditor";
import ImageDropzone from "@/components/ui/ImageDropzone";
import { Info, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import {
  AdminUser,
  Category,
  Division,
  FileRef,
  text as localText,
} from "@/lib/types";

export interface MuseumSectionDraft {
  header: string;
  paragraph: string;
  images: FileRef[];
}

export interface MuseumEditorValue {
  title: string;
  content: string;
  description: string;
  visibility: "Visible" | "Hidden";
  business: Division;
  authorId: string;
  categoryId: string;
  tag: string;
  coverImage: FileRef[];
  sections: MuseumSectionDraft[];
}

export const emptyMuseumSection = (): MuseumSectionDraft => ({
  header: "",
  paragraph: "",
  images: [],
});

export const emptyMuseumValue = (): MuseumEditorValue => ({
  title: "",
  content: "",
  description: "",
  visibility: "Hidden",
  business: "residential",
  authorId: "",
  categoryId: "",
  tag: "",
  coverImage: [],
  sections: [],
});

interface MuseumEditorFormProps {
  value: MuseumEditorValue;
  onChange: (next: MuseumEditorValue) => void;
  titleError?: boolean;
}

const TAGS = ["House move", "Storage lot", "Workshop", "Announcement"];

/**
 * The two-column authoring screen shared by "Add New Project to Museum" and
 * "Edit Project Details" — identical in the designs apart from their headers.
 */
export default function MuseumEditorForm({
  value,
  onChange,
  titleError,
}: MuseumEditorFormProps) {
  const [authors, setAuthors] = useState<AdminUser[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // Author and category options come from the server, not a hardcoded list.
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api.list<AdminUser>("/users", { limit: 100 }).catch(() => ({ data: [] })),
      api
        .list<Category>("/categories", { limit: 100 })
        .catch(() => ({ data: [] })),
    ]).then(([userResult, categoryResult]) => {
      if (cancelled) return;
      setAuthors(userResult.data ?? []);
      setCategories(categoryResult.data ?? []);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const set = <K extends keyof MuseumEditorValue>(
    key: K,
    next: MuseumEditorValue[K]
  ) => onChange({ ...value, [key]: next });

  const setSection = (index: number, next: Partial<MuseumSectionDraft>) =>
    set(
      "sections",
      value.sections.map((section, i) =>
        i === index ? { ...section, ...next } : section
      )
    );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      {/* Main column */}
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
          <label
            htmlFor="museum-title"
            className="mb-2 block text-xs font-extrabold text-slate-900"
          >
            Title
          </label>
          <input
            id="museum-title"
            type="text"
            placeholder="Enter Title"
            value={value.title}
            aria-invalid={Boolean(titleError)}
            onChange={(e) => set("title", e.target.value)}
            className={`h-12 w-full rounded-xl border bg-white px-4 text-sm font-medium text-slate-800 transition-colors duration-150 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              titleError
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                : "border-slate-200 focus:border-slate-400 focus:ring-slate-900/10"
            }`}
          />
          {titleError && (
            <p className="mt-1.5 text-[11px] font-medium text-rose-600">
              Please enter a title.
            </p>
          )}

          <span className="mb-2 mt-5 block text-xs font-extrabold text-slate-900">
            Content
          </span>

          <RichTextEditor
            value={value.content}
            onChange={(html) => set("content", html)}
          />
        </div>

        {/* Sections — the museum article is told in numbered blocks. */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Sections</h2>
              <p className="mt-1 text-xs font-normal text-slate-500">
                Each section gets a header, a paragraph and its own photo strip.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                set("sections", [...value.sections, emptyMuseumSection()])
              }
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#eef2f7] px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Section</span>
            </button>
          </div>

          {value.sections.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-center text-xs font-medium text-slate-500">
              No sections yet. The article will use the Content field above.
            </p>
          ) : (
            <div className="mt-4 space-y-5">
              {value.sections.map((section, index) => (
                <div
                  key={index}
                  className="space-y-3 rounded-xl border border-slate-200/70 bg-slate-50/60 p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Section {index + 1}
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        set(
                          "sections",
                          value.sections.filter((_, i) => i !== index)
                        )
                      }
                      className="cursor-pointer rounded p-1 text-rose-400 transition-colors hover:text-rose-600"
                      title={`Remove section ${index + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="Section header"
                    value={section.header}
                    onChange={(e) => setSection(index, { header: e.target.value })}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 placeholder:font-normal placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />

                  <textarea
                    rows={4}
                    placeholder="Section paragraph"
                    value={section.paragraph}
                    onChange={(e) =>
                      setSection(index, { paragraph: e.target.value })
                    }
                    className="w-full resize-y rounded-xl border border-slate-200 bg-white p-4 text-sm font-normal text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />

                  <div className="rounded-xl border border-slate-200/70 bg-white p-4">
                    <ImageDropzone
                      value={section.images}
                      onChange={(images) => setSection(index, { images })}
                      max={3}
                      label="Section Images"
                      helpText="Up to three photos for this section"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Excerpt */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
          <label
            htmlFor="museum-description"
            className="text-sm font-extrabold text-slate-900"
          >
            Excerpt
          </label>
          <p className="mt-2 text-sm font-normal text-slate-500">
            Add a summary of the post to appear on your home page or blog.
          </p>
          <textarea
            id="museum-description"
            rows={3}
            value={value.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Add a short summary…"
            className="mt-3 w-full resize-y rounded-xl border border-slate-200 bg-white p-4 text-sm font-normal text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
        </div>

        {/* Search engine listing */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
          <h2 className="text-sm font-extrabold text-slate-900">
            Search engine listing
          </h2>
          <p className="mt-3 text-sm font-medium text-slate-800">
            {value.title || "Project title"}
          </p>
          <p className="mt-0.5 text-xs font-normal text-slate-500">
            https://nickelbros.com › move-museum ›{" "}
            {value.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "") || "project-title"}
          </p>
          <p className="mt-1 text-sm font-normal text-slate-600">
            {value.description || "Add an excerpt to control this description."}
          </p>
        </div>
      </div>

      {/* Side column */}
      <div className="space-y-6">
        {/* Visibility */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Visibility</h2>
            <Info
              className="h-4 w-4 text-slate-400"
              aria-label="Visible projects appear on the public museum straight away."
            />
          </div>

          <div className="mt-3 space-y-2.5">
            {(["Visible", "Hidden"] as const).map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-center gap-2.5 text-sm font-normal text-slate-800"
              >
                <input
                  type="radio"
                  name="museum-visibility"
                  value={option}
                  checked={value.visibility === option}
                  onChange={() => set("visibility", option)}
                  className="h-4 w-4 cursor-pointer accent-[#16a34a]"
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Cover image */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <ImageDropzone
            value={value.coverImage}
            onChange={(coverImage) => set("coverImage", coverImage)}
            max={1}
            label="Cover Image"
          />
        </div>

        {/* Organization */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <h2 className="text-sm font-extrabold text-slate-900">Organization</h2>

          <div className="mt-3 space-y-4">
            <SelectField
              id="museum-author"
              label="Author"
              placeholder={authors.length ? "Select Author" : "No team members yet"}
              value={value.authorId}
              options={authors.map((admin) => ({
                value: admin._id,
                label: admin.name,
              }))}
              onChange={(v) => set("authorId", v)}
            />
            <SelectField
              id="museum-business"
              label="Business"
              placeholder="Select Business"
              value={value.business}
              options={[
                { value: "residential", label: "Residential" },
                { value: "industrial", label: "Industrial" },
                { value: "both", label: "Both" },
              ]}
              onChange={(v) => set("business", v as Division)}
            />
            <SelectField
              id="museum-category"
              label="Select Category"
              placeholder={
                categories.length ? "Select Category" : "No categories yet"
              }
              value={value.categoryId}
              options={categories.map((category) => ({
                value: category._id,
                label: localText(category.title),
              }))}
              onChange={(v) => set("categoryId", v)}
            />
            <SelectField
              id="museum-tag"
              label="Tags"
              placeholder="Select Tag"
              value={value.tag}
              options={TAGS.map((tag) => ({ value: tag, label: tag }))}
              onChange={(v) => set("tag", v)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function SelectField({
  id,
  label,
  placeholder,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-extrabold text-slate-900">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-11 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium transition-colors duration-150 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 ${
          value ? "text-slate-800" : "text-slate-500"
        }`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
