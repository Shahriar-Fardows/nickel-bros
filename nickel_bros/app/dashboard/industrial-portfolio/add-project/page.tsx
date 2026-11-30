"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Loader2, Save } from "lucide-react";
import { SuccessModal } from "@/components/ui/ModalPopup";
import ProjectEditorForm, {
  ProjectEditorValue,
  emptyProjectValue,
} from "@/components/portfolio/ProjectEditorForm";
import { api, ApiError } from "@/lib/api";
import { editorValueToProjectPayload } from "@/lib/project";
import { ContentStatus } from "@/lib/types";

export default function AddNewPortfolioPage() {
  const router = useRouter();
  const [value, setValue] = useState<ProjectEditorValue>(emptyProjectValue);
  const [titleError, setTitleError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [showDraftSuccess, setShowDraftSuccess] = useState(false);

  const save = async (status: ContentStatus) => {
    if (!value.title.trim()) {
      setTitleError(true);
      document.getElementById("project-title")?.focus();
      return;
    }
    if (saving) return;

    setSaving(true);
    setSaveError(null);
    try {
      await api.post("/projects", editorValueToProjectPayload(value, status));
      if (status === "published") setShowSaveSuccess(true);
      else setShowDraftSuccess(true);
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the portfolio."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-slate-500 font-medium">
        <Link
          href="/dashboard/industrial-portfolio"
          className="hover:text-slate-700 transition-colors"
        >
          Industrial Portfolio
        </Link>
        <span>&gt;</span>
        <span className="text-[#fca311] font-semibold">Add New Portfolio</span>
      </nav>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save("published");
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Add New Portfolio
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
              Fill in the details below to add an industrial project
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void save("draft")}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl border border-slate-200/80 transition flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <Save className="w-4 h-4 text-slate-500" />
              <span>Save to drafts</span>
            </button>

            <button
              type="submit"
              className="px-6 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-md transition duration-200 active:scale-[0.99] flex items-center gap-2 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Bookmark className="w-4 h-4 fill-slate-900" />
              )}
              <span>Save Portfolio</span>
            </button>
          </div>
        </div>

        {saveError && (
          <p
            role="alert"
            className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
          >
            {saveError}
          </p>
        )}

        <ProjectEditorForm
          value={value}
          onChange={(next) => {
            setValue(next);
            if (next.title.trim()) setTitleError(false);
          }}
          titleError={titleError}
        />
      </form>

      <SuccessModal
        open={showSaveSuccess}
        onClose={() => {
          setShowSaveSuccess(false);
          router.push("/dashboard/industrial-portfolio");
        }}
        title="Portfolio Saved Successfully!"
        message="Your new industrial project is now live on the site."
        buttonText="Go to Portfolio"
      />

      <SuccessModal
        open={showDraftSuccess}
        onClose={() => {
          setShowDraftSuccess(false);
          router.push("/dashboard/industrial-portfolio");
        }}
        title="Saved to Drafts"
        message="This portfolio draft has been saved to your workspace."
        buttonText="Back to Portfolio"
      />
    </div>
  );
}
