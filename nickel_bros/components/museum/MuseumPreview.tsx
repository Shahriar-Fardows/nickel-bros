"use client";

import React, { useEffect } from "react";
import { fileUrl } from "@/lib/api";
import { MuseumProject, text as localText } from "@/lib/types";

interface MuseumPreviewProps {
  project: MuseumProject | null;
  onClose: () => void;
}

/**
 * Reader's view of a museum project — what the published article will look
 * like. Shown from both the list's eye action and the detail page's
 * "Preview Project" link, so the two can never drift apart.
 */
export default function MuseumPreview({ project, onClose }: MuseumPreviewProps) {
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [project, onClose]);

  if (!project) return null;

  const [first, ...rest] = project.sections ?? [];
  const cover = project.coverImage?.url;

  return (
    <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-xs animate-in fade-in duration-200 sm:p-8">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Project preview"
        className="my-auto w-full max-w-[820px] space-y-6 rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 sm:p-8"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
            Project Preview
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-[#eef2f7] px-5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200"
          >
            Close
          </button>
        </div>

        {/* Article */}
        <article className="space-y-5">
          <h3 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {localText(first?.header) || localText(project.title)}
          </h3>

          {cover ? (
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl(cover)}
                alt={project.coverImage?.alt ?? ""}
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}

          {first ? (
            <p className="text-sm font-normal leading-relaxed text-slate-700">
              {localText(first.paragraph)}
            </p>
          ) : (
            <div
              className="prose-sm max-w-none text-sm font-normal leading-relaxed text-slate-700 [&_a]:text-blue-600 [&_h1]:text-xl [&_h1]:font-extrabold [&_h2]:text-lg [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5"
              dangerouslySetInnerHTML={{
                __html: localText(project.body) || localText(project.description),
              }}
            />
          )}

          {first?.images?.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {first.images.map((image, i) => (
                <div
                  key={i}
                  className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={fileUrl(image.url)}
                    alt={image.alt ?? ""}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          ) : null}

          {rest.map((sectionItem, index) => (
            <div key={index} className="space-y-5">
              {localText(sectionItem.header) ? (
                <h4 className="text-lg font-bold text-slate-900">
                  {localText(sectionItem.header)}
                </h4>
              ) : null}

              <p className="text-sm font-normal leading-relaxed text-slate-700">
                {localText(sectionItem.paragraph)}
              </p>

              {sectionItem.images?.length ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {sectionItem.images.slice(0, 2).map((image, i) => (
                    <div
                      key={i}
                      className="relative aspect-[16/10] overflow-hidden rounded-xl bg-slate-100"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={fileUrl(image.url)}
                        alt={image.alt ?? ""}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </article>
      </div>
    </div>
  );
}
