"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Bookmark, Loader2, Save } from "lucide-react";
import { SuccessModal } from "@/components/ui/ModalPopup";
import ProjectEditorForm, {
  ProjectEditorValue,
  emptyProjectValue,
} from "@/components/portfolio/ProjectEditorForm";
import { api, ApiError } from "@/lib/api";
import { editorValueToProjectPayload, projectToEditorValue } from "@/lib/project";
import { ContentStatus, Project } from "@/lib/types";

/**
 * Shared by `/edit-project` and `/edit-project/[id]` — the id route renders
 * this component, so both URLs stay one screen.
 */
export default function EditPortfolioPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = (params?.id as string) || "";

  const [value, setValue] = useState<ProjectEditorValue>(emptyProjectValue);
  const [loading, setLoading] = useState(Boolean(projectId));
  const [titleError, setTitleError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [showDraftSuccess, setShowDraftSuccess] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;

    api
      .get<Project>(`/projects/${projectId}`)
      .then((project) => {
        if (cancelled) return;
        setValue(projectToEditorValue(project));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setSaveError(
          err instanceof ApiError ? err.message : "Could not load the project."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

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
      const payload = editorValueToProjectPayload(value, status);
      if (projectId) await api.patch(`/projects/${projectId}`, payload);
      else await api.post("/projects", payload);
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
        <span className="text-[#fca311] font-semibold">Edit Portfolio</span>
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
              Edit Portfolio
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
              Update the details below and save your changes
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
              <span>Save Changes</span>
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

        {loading ? (
          <p className="py-16 text-center text-sm font-medium text-slate-500">
            Loading the project…
          </p>
        ) : (
          <ProjectEditorForm
            value={value}
            onChange={(next) => {
              setValue(next);
              if (next.title.trim()) setTitleError(false);
            }}
            titleError={titleError}
          />
        )}
      </form>

      <SuccessModal
        open={showSaveSuccess}
        onClose={() => {
          setShowSaveSuccess(false);
          router.push(projectId
            ? `/dashboard/industrial-portfolio/${projectId}`
            : "/dashboard/industrial-portfolio");
        }}
        title="Changes Saved Successfully!"
        message="This industrial portfolio has been updated."
        buttonText="View Portfolio"
      />

      <SuccessModal
        open={showDraftSuccess}
        onClose={() => {
          setShowDraftSuccess(false);
          router.push("/dashboard/industrial-portfolio");
        }}
        title="Moved to Drafts"
        message="This portfolio is now a draft and is off the live site."
        buttonText="Back to Portfolio"
      />
    </div>
  );
}
