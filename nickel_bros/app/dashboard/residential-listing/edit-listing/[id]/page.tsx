"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Bookmark, Loader2, Save } from "lucide-react";
import { SuccessModal } from "@/components/ui/ModalPopup";
import ListingEditorForm, {
  ListingEditorValue,
  emptyListingValue,
} from "@/components/listing/ListingEditorForm";
import { api, ApiError } from "@/lib/api";
import { editorValueToHousePayload, houseToEditorValue } from "@/lib/listing";
import { ContentStatus, House } from "@/lib/types";

export default function EditListingPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = (params?.id as string) || "";

  const [value, setValue] = useState<ListingEditorValue>(emptyListingValue);
  const [loading, setLoading] = useState(true);
  const [nameError, setNameError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [showDraftSuccess, setShowDraftSuccess] = useState(false);

  useEffect(() => {
    if (!listingId) return;
    let cancelled = false;

    api
      .get<House>(`/houses/${listingId}`)
      .then((house) => {
        if (cancelled) return;
        setValue(houseToEditorValue(house));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setSaveError(
          err instanceof ApiError ? err.message : "Could not load the listing."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listingId]);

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
      await api.patch(
        `/houses/${listingId}`,
        editorValueToHousePayload(value, status)
      );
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
        <span className="text-[#fca311] font-semibold">Edit Listing</span>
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
              Edit Listing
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
            Loading the listing…
          </p>
        ) : (
          <ListingEditorForm
            value={value}
            onChange={(next) => {
              setValue(next);
              if (next.name.trim()) setNameError(false);
            }}
            nameError={nameError}
          />
        )}
      </form>

      <SuccessModal
        open={showSaveSuccess}
        onClose={() => {
          setShowSaveSuccess(false);
          router.push(`/dashboard/residential-listing/${listingId}`);
        }}
        title="Changes Saved Successfully!"
        message="This residential listing has been updated."
        buttonText="View Listing"
      />

      <SuccessModal
        open={showDraftSuccess}
        onClose={() => {
          setShowDraftSuccess(false);
          router.push("/dashboard/residential-listing");
        }}
        title="Moved to Drafts"
        message="This listing is now a draft and is off the live site."
        buttonText="Back to Listings"
      />
    </div>
  );
}
