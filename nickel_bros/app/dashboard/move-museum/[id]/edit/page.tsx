"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronRight, Eye, Loader2, Save } from "lucide-react";
import MuseumEditorForm, {
  MuseumEditorValue,
  emptyMuseumValue,
} from "@/components/museum/MuseumEditorForm";
import MuseumPreview from "@/components/museum/MuseumPreview";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError } from "@/lib/api";
import { editorValueToPayload, museumToEditorValue } from "@/lib/museum";
import { MuseumProject } from "@/lib/types";

export default function EditMuseumProjectPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = (params?.id as string) || "";

  const [project, setProject] = useState<MuseumProject | null>(null);
  const [value, setValue] = useState<MuseumEditorValue>(emptyMuseumValue);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [titleError, setTitleError] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;

    api
      .get<MuseumProject>(`/museum-projects/${projectId}`)
      .then((doc) => {
        if (cancelled) return;
        setProject(doc);
        setValue(museumToEditorValue(doc));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiError ? err.message : "Could not load the project."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const handlePublishClick = () => {
    if (!value.title.trim()) {
      setTitleError(true);
      document.getElementById("museum-title")?.focus();
      return;
    }
    setConfirmOpen(true);
  };

  const handleSave = async () => {
    setConfirmOpen(false);
    setSaving(true);
    setSaveError(null);
    try {
      await api.patch(
        `/museum-projects/${projectId}`,
        editorValueToPayload(value)
      );
      setSaved(true);
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the changes."
      );
    } finally {
      setSaving(false);
    }
  };

  /** The preview reads the server shape, so merge the unsaved edits into it. */
  const previewProject: MuseumProject | null =
    project && showPreview
      ? {
          ...project,
          ...editorValueToPayload(value),
          sections: value.sections.map((section) => ({
            header: { en: section.header },
            paragraph: { en: section.paragraph },
            images: section.images,
          })),
        }
      : null;

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm font-medium text-slate-500">
        <Link
          href="/dashboard/move-museum"
          className="transition-colors hover:text-slate-900"
        >
          Move Museum
        </Link>
        <ChevronRight className="h-4 w-4 text-slate-400" />
        <span className="font-semibold text-slate-900">Edit Project Detail</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Edit Project Details
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-normal text-slate-500">
            Edit and manage all Move Museum below
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowPreview(true)}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#eef2f7] px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
            <span>Preview</span>
          </button>

          <button
            onClick={handlePublishClick}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#fca311] px-6 text-sm font-extrabold text-slate-900 shadow-xs transition-colors duration-150 hover:bg-[#e8950c] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Publish</span>
          </button>
        </div>
      </div>

      {(saveError || loadError) && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {saveError ?? loadError}
        </p>
      )}

      {loading ? (
        <p className="py-16 text-center text-sm font-medium text-slate-500">
          Loading the project…
        </p>
      ) : (
        <MuseumEditorForm
          value={value}
          onChange={(next) => {
            setValue(next);
            if (next.title.trim()) setTitleError(false);
          }}
          titleError={titleError}
        />
      )}

      <MuseumPreview
        project={previewProject}
        onClose={() => setShowPreview(false)}
      />

      <ConfirmationModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleSave}
        title="Save Changes?"
        message={
          <>
            You are about to save changes made to{" "}
            <strong className="font-extrabold text-slate-900">{value.title}</strong>
            . Would you want to proceed with this?
          </>
        }
        confirmText="Save Changes"
      />

      <SuccessModal
        open={saved}
        onClose={() => {
          setSaved(false);
          router.push(`/dashboard/move-museum/${projectId}`);
        }}
        title="Changes Saved Successfully!"
        message="Your changes have been saved successfully."
        buttonText="Okay"
      />
    </div>
  );
}
