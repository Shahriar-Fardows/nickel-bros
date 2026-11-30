"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Loader2, Save } from "lucide-react";
import MuseumEditorForm, {
  MuseumEditorValue,
  emptyMuseumValue,
} from "@/components/museum/MuseumEditorForm";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError } from "@/lib/api";
import { editorValueToPayload } from "@/lib/museum";

export default function AddMuseumProjectPage() {
  const router = useRouter();
  const [value, setValue] = useState<MuseumEditorValue>(emptyMuseumValue);
  const [titleError, setTitleError] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [published, setPublished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handlePublishClick = () => {
    if (!value.title.trim()) {
      setTitleError(true);
      document.getElementById("museum-title")?.focus();
      return;
    }
    setConfirmOpen(true);
  };

  const handlePublish = async () => {
    setConfirmOpen(false);
    setSaving(true);
    setSaveError(null);
    try {
      await api.post("/museum-projects", editorValueToPayload(value));
      setPublished(true);
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the project."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm font-medium text-slate-500">
        <Link
          href="/dashboard/move-museum"
          className="transition-colors hover:text-slate-900"
        >
          Nickel Bros Move Museum
        </Link>
        <ChevronRight className="h-4 w-4 text-slate-400" />
        <span className="font-semibold text-slate-900">Add New</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Add New Project to Museum
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-normal text-slate-500">
            Create and manage all projects and libraries below
          </p>
        </div>

        <button
          onClick={handlePublishClick}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#fca311] px-6 text-sm font-extrabold text-slate-900 shadow-xs transition-colors duration-150 hover:bg-[#e8950c] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Publish Project</span>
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

      <MuseumEditorForm
        value={value}
        onChange={(next) => {
          setValue(next);
          if (next.title.trim()) setTitleError(false);
        }}
        titleError={titleError}
      />

      <ConfirmationModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handlePublish}
        title="Publish To Museum?"
        message={
          <>
            You are about to publish{" "}
            <strong className="font-extrabold text-slate-900">{value.title}</strong>
            . Would you want to proceed with this?
          </>
        }
        confirmText="Publish Project"
      />

      <SuccessModal
        open={published}
        onClose={() => {
          setPublished(false);
          router.push("/dashboard/move-museum");
        }}
        title="Project Published Successfully!"
        message={
          <>
            You have successfully published{" "}
            <strong className="font-extrabold text-slate-900">{value.title}</strong>.
          </>
        }
        buttonText="Okay"
      />
    </div>
  );
}
