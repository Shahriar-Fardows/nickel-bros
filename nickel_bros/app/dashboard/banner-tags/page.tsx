"use client";

import React, { useState } from "react";
import {
  Plus,
  Trash2,
  Edit3,
} from "lucide-react";
import { ConfirmationModal, ModalSubject, SuccessModal } from "@/components/ui/ModalPopup";
import SlideOver from "@/components/ui/SlideOver";
import ColorPicker from "@/components/ui/ColorPicker";
import { withAlpha } from "@/lib/color";
import { api, ApiError } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { BannerTag, text, toLocalized } from "@/lib/types";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";

export default function BannerTagManagementPage() {
  const { items: tags, loading, error, reload } = useCollection<BannerTag>(
    "/banner-tags",
    { limit: 100, sort: "order" }
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Drawer / Slide-Over State
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingTagId, setEditingTagId] = useState<string | null>(null);

  // Drawer Form State
  const [tagName, setTagName] = useState("");
  const [buttonColour, setButtonColour] = useState("#4F46E5");
  const [buttonAlpha, setButtonAlpha] = useState(100);
  const [textColour, setTextColour] = useState("#FFFFFF");
  const [textAlpha, setTextAlpha] = useState(100);
  const [nameError, setNameError] = useState(false);

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<BannerTag | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  const handleOpenAddDrawer = () => {
    setEditingTagId(null);
    setTagName("");
    setButtonColour("#4F46E5");
    setButtonAlpha(100);
    setTextColour("#FFFFFF");
    setTextAlpha(100);
    setNameError(false);
    setShowDrawer(true);
  };

  const handleOpenEditDrawer = (tag: BannerTag) => {
    setEditingTagId(tag._id);
    setTagName(text(tag.title));
    setButtonColour(tag.buttonColour);
    setButtonAlpha(tag.buttonAlpha);
    setTextColour(tag.textColour);
    setTextAlpha(tag.textAlpha);
    setNameError(false);
    setShowDrawer(true);
  };

  const handleSaveBannerTag = async () => {
    if (!tagName.trim()) {
      setNameError(true);
      document.getElementById("banner-tag-name")?.focus();
      return;
    }
    if (saving) return;

    const payload = {
      title: toLocalized(tagName.trim()),
      buttonColour,
      buttonAlpha,
      textColour,
      textAlpha,
    };

    setSaving(true);
    setSaveError(null);
    try {
      if (editingTagId) {
        await api.patch(`/banner-tags/${editingTagId}`, payload);
      } else {
        await api.post("/banner-tags", payload);
      }
      setShowDrawer(false);
      reload();
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save the banner tag."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/banner-tags/${deleteTarget._id}`);
      setDeleteTarget(null);
      setShowDeleteSuccess(true);
      reload();
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not delete the banner tag."
      );
      setDeleteTarget(null);
    }
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Banner Tag Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-normal mt-1">
            Add and manage regions and their prices and configurations here
          </p>
        </div>

        <button
          onClick={handleOpenAddDrawer}
          className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Add New Tag</span>
        </button>
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <TableFrame>
          <WideOnly>
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-100 bg-[#f8fafc] text-slate-800 text-sm font-bold">
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">Tag</th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">
                  Status
                </th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">
                  Button Colour
                </th>
                <th className="py-4 px-6 font-bold text-slate-900 text-sm">
                  Text Colour
                </th>
                <th className="py-4 px-6 text-right font-bold text-slate-900 text-sm">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm font-medium text-slate-400">
                    Loading banner tags…
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm font-semibold text-rose-600">
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && tags.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm font-medium text-slate-400">
                    No banner tags yet. Add your first one.
                  </td>
                </tr>
              )}
              {!loading && !error && tags.map((tag) => (
                <tr
                  key={tag._id}
                  className="hover:bg-slate-50/50 transition-colors duration-150"
                >
                  {/* Tag Name */}
                  <td className="py-4 px-6 font-bold text-slate-900 text-sm">
                    {text(tag.title)}
                  </td>

                  {/* Listings Used */}
                  <td className="py-4 px-6 text-slate-700 font-semibold text-sm">
                    {tag.isActive ? "Active" : "Inactive"}
                  </td>

                  {/* Button Colour */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <span className="alpha-checker w-4 h-4 rounded-full inline-block shadow-2xs border border-slate-200 overflow-hidden">
                        <span
                          className="block w-full h-full rounded-full"
                          style={{
                            backgroundColor: withAlpha(
                              tag.buttonColour,
                              tag.buttonAlpha
                            ),
                          }}
                        />
                      </span>
                      <span className="text-slate-700 font-semibold text-sm font-mono uppercase">
                        {tag.buttonColour}
                      </span>
                    </div>
                  </td>

                  {/* Text Colour */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <span className="alpha-checker w-4 h-4 rounded-full inline-block shadow-2xs border border-slate-200 overflow-hidden">
                        <span
                          className="block w-full h-full rounded-full"
                          style={{
                            backgroundColor: withAlpha(
                              tag.textColour,
                              tag.textAlpha
                            ),
                          }}
                        />
                      </span>
                      <span className="text-slate-700 font-semibold text-sm font-mono uppercase">
                        {tag.textColour}
                      </span>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setDeleteTarget(tag)}
                        className="p-1 text-rose-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4 stroke-[1.75]" />
                      </button>

                      <button
                        onClick={() => handleOpenEditDrawer(tag)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4 stroke-[1.75]" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></WideOnly>

          <RecordList empty="No banner tags yet.">
            {!loading &&
              !error &&
              tags.map((tag) => (
                <RecordRow
                  key={tag._id}
                  title={text(tag.title)}
                  meta={[
                    tag.isActive ? "Active" : "Inactive",
                    <>
                      <span
                        className="h-3 w-3 rounded-full border border-slate-200"
                        style={{ backgroundColor: tag.buttonColour }}
                      />
                      {tag.buttonColour}
                    </>,
                  ]}
                  actions={
                    <>
                      <button
                        onClick={() => setDeleteTarget(tag)}
                        title="Delete tag"
                        className={`${RECORD_ACTION} text-rose-400 hover:bg-rose-50 hover:text-rose-600`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEditDrawer(tag)}
                        title="Edit tag"
                        className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                    </>
                  }
                />
              ))}
          </RecordList>
        </TableFrame>
      </div>

      {/* ADD / EDIT SLIDE-OVER */}
      <SlideOver
        open={showDrawer}
        onClose={() => setShowDrawer(false)}
        title={editingTagId ? "Edit Banner Tag" : "Add New Banner Tag"}
        footer={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveBannerTag}
              disabled={saving}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#fca311] px-6 text-[13px] font-bold text-slate-900 shadow-sm transition-colors duration-150 hover:bg-[#e8950c] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 cursor-pointer sm:w-auto"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              <span>
                {saving
                  ? "Saving…"
                  : editingTagId
                    ? "Save Changes"
                    : "Add Banner Tag"}
              </span>
            </button>
          </div>
        }
      >
        {saveError && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
          >
            {saveError}
          </p>
        )}

        <div className="space-y-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
          {/* Tag name */}
          <div>
            <label
              htmlFor="banner-tag-name"
              className="mb-2 block text-[12px] font-semibold text-slate-800"
            >
              Tag
            </label>
            <input
              id="banner-tag-name"
              type="text"
              placeholder="Enter tag here"
              value={tagName}
              aria-invalid={nameError}
              aria-describedby={nameError ? "banner-tag-name-error" : undefined}
              onChange={(e) => {
                setTagName(e.target.value);
                if (nameError) setNameError(false);
              }}
              className={`h-11 w-full rounded-xl border bg-white px-3.5 text-[13px] font-medium text-slate-800 placeholder:font-normal placeholder:text-slate-300 transition-colors duration-150 focus:outline-none focus:ring-2 ${
                nameError
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                  : "border-slate-200 focus:border-slate-400 focus:ring-slate-900/10"
              }`}
            />
            {nameError && (
              <p
                id="banner-tag-name-error"
                className="mt-1.5 text-[11px] font-medium text-rose-600 animate-in fade-in slide-in-from-top-1 duration-150"
              >
                Enter a tag name before saving.
              </p>
            )}
          </div>

          {/* Button colour */}
          <div>
            <span className="mb-2 block text-[12px] font-semibold text-slate-800">
              Button Colour
            </span>
            <ColorPicker
              label="Button colour"
              value={buttonColour}
              onChange={setButtonColour}
              alpha={buttonAlpha}
              onAlphaChange={setButtonAlpha}
            />
          </div>

          {/* Text colour */}
          <div>
            <span className="mb-2 block text-[12px] font-semibold text-slate-800">
              Text Colour
            </span>
            <ColorPicker
              label="Text colour"
              value={textColour}
              onChange={setTextColour}
              alpha={textAlpha}
              onAlphaChange={setTextAlpha}
            />
          </div>

          {/* Live preview */}
          <div>
            <span className="mb-2 block text-[12px] font-semibold text-slate-800">
              Preview
            </span>
            <div
              className="inline-flex h-8 max-w-full items-center truncate rounded-lg px-4 text-[13px] font-medium transition-colors duration-150"
              style={{
                backgroundColor: withAlpha(buttonColour, buttonAlpha),
                color: withAlpha(textColour, textAlpha),
              }}
            >
              {tagName || "Tag Description"}
            </div>
          </div>
        </div>
      </SlideOver>

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmationModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Banner Tag?"
        message={
          <>
            You are about to delete{" "}
            <ModalSubject>{text(deleteTarget?.title)}</ModalSubject>. Would you
            want to proceed with this?
          </>
        }
        confirmText="Delete Tag"
      />


      <SuccessModal
        open={showDeleteSuccess}
        onClose={() => setShowDeleteSuccess(false)}
        title="Tag Deleted Successfully!"
        message="The banner tag has been removed from every listing that used it."
        buttonText="Okay"
      />
    </div>
  );
}
