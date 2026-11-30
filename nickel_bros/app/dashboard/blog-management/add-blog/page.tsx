"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronRight, Info, Loader2, Save } from "lucide-react";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import ImageDropzone from "@/components/ui/ImageDropzone";
import RichTextEditor from "@/components/museum/RichTextEditor";
import { api, ApiError } from "@/lib/api";
import {
  AdminUser,
  Category,
  Division,
  FileRef,
  Post,
  text as localText,
  toLocalized,
} from "@/lib/types";

const SITE_ORIGIN = "https://nickelbros.com";

/** Mongoose slugifies on save; this only powers the SEO snippet preview. */
const previewSlug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function AddNewBlogForm() {
  const router = useRouter();
  const editingId = useSearchParams().get("id");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [visibility, setVisibility] = useState<"visible" | "hidden">("hidden");
  const [author, setAuthor] = useState("");
  const [division, setDivision] = useState<Division>("industrial");
  const [categoryId, setCategoryId] = useState("");
  const [thumbnail, setThumbnail] = useState<FileRef[]>([]);

  const [authors, setAuthors] = useState<AdminUser[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(Boolean(editingId));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [titleError, setTitleError] = useState(false);

  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [showPublishSuccess, setShowPublishSuccess] = useState(false);

  // Author + category pickers come from the server, not a hardcoded list.
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api.list<AdminUser>("/users", { limit: 100 }).catch(() => ({ data: [] })),
      api
        .list<Category>("/categories", { type: "post", limit: 100 })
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

  // Edit mode: hydrate the form from the post being edited.
  useEffect(() => {
    if (!editingId) return;
    let cancelled = false;

    api
      .get<Post>(`/posts/${editingId}`)
      .then((post) => {
        if (cancelled) return;
        setTitle(localText(post.title));
        setContent(localText(post.content));
        setExcerpt(localText(post.excerpt));
        setVisibility(post.status === "published" ? "visible" : "hidden");
        setDivision(post.division ?? "industrial");
        setThumbnail(post.thumbnail ? [post.thumbnail] : []);
        setCategoryId(
          typeof post.category === "object" && post.category
            ? post.category._id
            : (post.category ?? "")
        );
        setAuthor(
          typeof post.author === "object" && post.author
            ? post.author._id
            : (post.author ?? "")
        );
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setSaveError(
          err instanceof ApiError ? err.message : "Could not load the post."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [editingId]);

  const handlePublish = async () => {
    setShowPublishConfirm(false);
    if (!title.trim()) {
      setTitleError(true);
      document.getElementById("blog-title-input")?.focus();
      return;
    }

    const payload = {
      title: toLocalized(title.trim()),
      content: toLocalized(content),
      excerpt: toLocalized(excerpt.trim()),
      division,
      status: visibility === "visible" ? "published" : "draft",
      thumbnail: thumbnail[0] ?? undefined,
      category: categoryId || undefined,
      author: author || undefined,
    };

    setSaving(true);
    setSaveError(null);
    try {
      if (editingId) {
        await api.patch(`/posts/${editingId}`, payload);
      } else {
        await api.post("/posts", payload);
      }
      setShowPublishSuccess(true);
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the blog post."
      );
    } finally {
      setSaving(false);
    }
  };

  const heading = editingId ? "Edit Blog" : "Add New Blog";

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs font-semibold text-slate-400">
        <Link
          href="/dashboard/blog-management"
          className="hover:text-slate-700 transition"
        >
          Blog Management
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
        <span className="text-slate-800 font-bold">{heading}</span>
      </nav>

      {/* Page Title & Top Right Action Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {heading}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-normal mt-1">
            Write the post, choose where it appears, then publish it live.
          </p>
        </div>

        <button
          onClick={() => setShowPublishConfirm(true)}
          className="px-6 py-3 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4 stroke-[2.5]" />
          )}
          <span>{editingId ? "Save Changes" : "Publish Blog"}</span>
        </button>
      </div>

      {saveError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {saveError}
        </p>
      )}

      {loading ? (
        <p className="py-16 text-center text-sm font-medium text-slate-500">
          Loading the post…
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
          {/* Left Column - Main Editor Forms */}
          <div className="lg:col-span-2 space-y-6">
            {/* Title Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
              <label
                htmlFor="blog-title-input"
                className="block text-xs font-extrabold text-slate-900"
              >
                Title
              </label>
              <input
                id="blog-title-input"
                type="text"
                placeholder="Enter Title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (titleError) setTitleError(false);
                }}
                aria-invalid={titleError}
                className={`h-11 w-full rounded-xl border bg-white px-4 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition ${
                  titleError
                    ? "border-rose-400"
                    : "border-slate-200 focus:border-slate-400"
                }`}
              />
              {titleError && (
                <p className="text-xs font-semibold text-rose-600">
                  A title is required before publishing.
                </p>
              )}
            </div>

            {/* Content Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
              <label className="block text-xs font-extrabold text-slate-900">
                Content
              </label>
              <RichTextEditor value={content} onChange={setContent} />
            </div>

            {/* Excerpt Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-2">
              <label
                htmlFor="blog-excerpt"
                className="block text-xs font-extrabold text-slate-900"
              >
                Excerpt
              </label>
              <p className="text-xs text-slate-500 font-normal">
                A summary of the post, shown on the home page and the blog list.
              </p>
              <textarea
                id="blog-excerpt"
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Add a short summary…"
                className="w-full rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 transition resize-y"
              />
            </div>

            {/* Search Engine Listing (SEO) Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
              <h3 className="text-xs font-extrabold text-slate-900">
                Search engine listing
              </h3>

              <div className="space-y-1">
                <span className="block text-sm font-bold text-slate-900">
                  {title || "Blog title"}
                </span>
                <span className="block text-xs font-medium text-blue-600">
                  {SITE_ORIGIN} &gt; blog &gt; {previewSlug(title) || "blog-title"}
                </span>
                <span className="block text-xs text-slate-600 font-normal">
                  {excerpt || "Add an excerpt to control this description."}
                </span>
              </div>
            </div>
          </div>

          {/* Right Sidebar Column */}
          <div className="space-y-6">
            {/* Visibility Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-slate-900">
                  Visibility
                </h3>
                <Info
                  className="w-4 h-4 text-slate-400"
                  aria-label="Visible posts appear on the public site straight away."
                />
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-3 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="blog-visibility"
                    value="visible"
                    checked={visibility === "visible"}
                    onChange={() => setVisibility("visible")}
                    className="w-4 h-4 accent-[#fca311] border-slate-300"
                  />
                  <span>Visible</span>
                </label>

                <label className="flex items-center gap-3 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="blog-visibility"
                    value="hidden"
                    checked={visibility === "hidden"}
                    onChange={() => setVisibility("hidden")}
                    className="w-4 h-4 accent-[#fca311] border-slate-300"
                  />
                  <span>Hidden</span>
                </label>
              </div>
            </div>

            {/* Image Upload Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs">
              <ImageDropzone
                value={thumbnail}
                onChange={setThumbnail}
                max={1}
                label="Image"
              />
            </div>

            {/* Organization Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-5">
              <h3 className="text-xs font-extrabold text-slate-900">
                Organization
              </h3>

              {/* Author */}
              <div>
                <label
                  htmlFor="author-select"
                  className="block text-xs font-extrabold text-slate-900 mb-1.5"
                >
                  Author
                </label>
                <div className="relative">
                  <select
                    id="author-select"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full h-11 bg-white border border-slate-200 rounded-xl px-4 text-xs font-medium text-slate-700 appearance-none focus:outline-none focus:border-slate-400 cursor-pointer pr-10"
                  >
                    <option value="">Select Author</option>
                    {authors.map((admin) => (
                      <option key={admin._id} value={admin._id}>
                        {admin.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Business */}
              <div>
                <label
                  htmlFor="division-select"
                  className="block text-xs font-extrabold text-slate-900 mb-1.5"
                >
                  Business
                </label>
                <div className="relative">
                  <select
                    id="division-select"
                    value={division}
                    onChange={(e) => setDivision(e.target.value as Division)}
                    className="w-full h-11 bg-white border border-slate-200 rounded-xl px-4 text-xs font-medium text-slate-700 appearance-none focus:outline-none focus:border-slate-400 cursor-pointer pr-10"
                  >
                    <option value="industrial">Industrial</option>
                    <option value="residential">Residential</option>
                    <option value="both">Both</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Category */}
              <div>
                <label
                  htmlFor="category-select"
                  className="block text-xs font-extrabold text-slate-900 mb-1.5"
                >
                  Select Category
                </label>
                <div className="relative">
                  <select
                    id="category-select"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full h-11 bg-white border border-slate-200 rounded-xl px-4 text-xs font-medium text-slate-700 appearance-none focus:outline-none focus:border-slate-400 cursor-pointer pr-10"
                  >
                    <option value="">
                      {categories.length
                        ? "Select Category"
                        : "No categories yet"}
                    </option>
                    {categories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {localText(category.title)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION & SUCCESS MODALS */}
      <ConfirmationModal
        open={showPublishConfirm}
        onClose={() => setShowPublishConfirm(false)}
        onConfirm={handlePublish}
        title={editingId ? "Save Changes?" : "Publish Blog Post?"}
        message={
          visibility === "visible"
            ? "This post will appear on the live site straight away."
            : "This post will be saved as a draft and stay off the live site."
        }
        confirmText={editingId ? "Save Changes" : "Publish Blog"}
        cancelText="Cancel"
      />

      <SuccessModal
        open={showPublishSuccess}
        onClose={() => {
          setShowPublishSuccess(false);
          router.push("/dashboard/blog-management");
        }}
        title={editingId ? "Blog Post Updated" : "Blog Post Saved"}
        message="The blog post has been saved."
        buttonText="Okay"
      />
    </div>
  );
}

export default function AddNewBlogPage() {
  return (
    <Suspense
      fallback={
        <p className="py-16 text-center text-sm font-medium text-slate-500">
          Loading…
        </p>
      }
    >
      <AddNewBlogForm />
    </Suspense>
  );
}
