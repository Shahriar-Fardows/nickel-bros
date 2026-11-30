"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Loader2, Save } from "lucide-react";
import { SuccessModal } from "@/components/ui/ModalPopup";
import ListingEditorForm, {
  ListingEditorValue,
  emptyListingValue,
} from "@/components/listing/ListingEditorForm";
import { api, ApiError } from "@/lib/api";
import { editorValueToHousePayload } from "@/lib/listing";
import { ContentStatus } from "@/lib/types";

export default function AddNewListingPage() {
  const router = useRouter();
  const [value, setValue] = useState<ListingEditorValue>(emptyListingValue);
  const [nameError, setNameError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [showDraftSuccess, setShowDraftSuccess] = useState(false);

  const save = async (status: ContentStatus) => {
    if (!value.name.trim()) {
      setNameError(true);
      document.getElementById("listing-name")?.focus();
      return;
    }
    if (saving) return;

    setSaving(true);
    setSaveError(null);
    try {
      await api.post("/houses", editorValueToHousePayload(value, status));
      if (status === "published") setShowSaveSuccess(true);
      else setShowDraftSuccess(true);
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the listing."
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
          href="/dashboard/residential-listing"
          className="hover:text-slate-700 transition-colors"
        >
          Residential Listing
        </Link>
        <span>&gt;</span>
        <span className="text-[#fca311] font-semibold">Add New Listing</span>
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
              Add New Listing
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
              Fill in the details below to add a listing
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
              <span>Save Listing</span>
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

        <ListingEditorForm
          value={value}
          onChange={(next) => {
            setValue(next);
            if (next.name.trim()) setNameError(false);
          }}
          nameError={nameError}
        />
      </form>

      <SuccessModal
        open={showSaveSuccess}
        onClose={() => {
          setShowSaveSuccess(false);
          router.push("/dashboard/residential-listing");
        }}
        title="Listing Saved Successfully!"
        message="Your new residential listing is now live on the site."
        buttonText="Go to Listings"
      />

      <SuccessModal
        open={showDraftSuccess}
        onClose={() => {
          setShowDraftSuccess(false);
          router.push("/dashboard/residential-listing");
        }}
        title="Saved to Drafts"
        message="This listing draft has been saved to your workspace."
        buttonText="Back to Listings"
      />
    </div>
  );
}
