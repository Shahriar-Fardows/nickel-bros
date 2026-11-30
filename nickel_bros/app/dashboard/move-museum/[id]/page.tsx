"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronRight, Edit3, Trash2 } from "lucide-react";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import MuseumPreview from "@/components/museum/MuseumPreview";
import { api, ApiError, fileUrl } from "@/lib/api";
import { MuseumProject, formatDate, text as localText } from "@/lib/types";

export default function MuseumProjectDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = (params?.id as string) || "";

  const [project, setProject] = useState<MuseumProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showPreview, setShowPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;

    api
      .get<MuseumProject>(`/museum-projects/${projectId}`)
      .then((doc) => {
        if (cancelled) return;
        setProject(doc);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError ? err.message : "Could not load the project."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const handleToggleFeatured = async () => {
    if (!project) return;
    const next = !project.isFeatured;
    try {
      await api.patch(`/museum-projects/${project._id}`, { isFeatured: next });
      setProject({ ...project, isFeatured: next });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not update the project."
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!project) return;
    setConfirmDelete(false);
    try {
      await api.delete(`/museum-projects/${project._id}`);
      setDeleted(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not delete the project."
      );
    }
  };

  if (loading) {
    return (
      <p className="py-16 text-center text-sm font-medium text-slate-500">
        Loading the project…
      </p>
    );
  }

  if (!project) {
    return (
      <div className="space-y-4 py-16 text-center">
        <p className="text-sm font-semibold text-rose-600">
          {error ?? "That project could not be found."}
        </p>
        <Link
          href="/dashboard/move-museum"
          className="text-sm font-semibold text-slate-900 underline underline-offset-4"
        >
          Back to the Move Museum
        </Link>
      </div>
    );
  }

  const authorName =
    typeof project.author === "object" && project.author
      ? project.author.name
      : project.authorName || "—";

  const categoryName =
    typeof project.category === "object" && project.category
      ? localText(project.category.title)
      : "—";

  const sections = project.sections ?? [];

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
        <span className="font-semibold text-[#fca311]">Project Details</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Project Details
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-4">
            <span className="text-sm font-normal text-slate-600">
              {authorName}
            </span>
            <span className="text-sm font-normal tabular-nums text-slate-600">
              {formatDate(project.publishedAt || project.createdAt)}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={project.isFeatured}
              onClick={handleToggleFeatured}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200/80 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300"
            >
              <span
                className={`flex h-3.5 w-6 items-center rounded-full p-0.5 transition-all ${
                  project.isFeatured
                    ? "justify-end bg-[#1e293b]"
                    : "justify-start bg-slate-300"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-white shadow-2xs" />
              </span>
              <span>Featured</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={() => setShowPreview(true)}
            className="cursor-pointer text-sm font-semibold text-slate-700 underline underline-offset-4 transition-colors hover:text-slate-900"
          >
            Preview Project
          </button>

          <button
            onClick={() => setConfirmDelete(true)}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#eef2f7] px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>

          <Link
            href={`/dashboard/move-museum/${project._id}/edit`}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#fca311] px-6 text-sm font-extrabold text-slate-900 shadow-xs transition-colors duration-150 hover:bg-[#e8950c] cursor-pointer"
          >
            <Edit3 className="h-4 w-4" />
            <span>Edit Project</span>
          </Link>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {error}
        </p>
      )}

      {/* Body */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Sections */}
        <div className="space-y-8">
          {sections.length === 0 ? (
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4">
              <h3 className="text-sm font-extrabold text-slate-900">Content</h3>
              <div
                className="mt-2 text-sm font-normal leading-relaxed text-slate-700 [&_a]:text-blue-600 [&_ul]:list-disc [&_ul]:pl-5"
                dangerouslySetInnerHTML={{
                  __html:
                    localText(project.body) ||
                    "<p>This project has no content yet.</p>",
                }}
              />
            </div>
          ) : (
            sections.map((sectionItem, index) => (
              <section key={index} className="space-y-3">
                <h2 className="text-base font-extrabold text-slate-900">
                  Section {index + 1}
                </h2>

                <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4">
                  <h3 className="text-sm font-extrabold text-slate-900">Header</h3>
                  <p className="mt-2 text-sm font-normal text-slate-700">
                    {localText(sectionItem.header) || "—"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Paragraph 1
                  </h3>
                  <p className="mt-2 text-sm font-normal leading-relaxed text-slate-700">
                    {localText(sectionItem.paragraph) || "—"}
                  </p>
                </div>

                {sectionItem.images?.length ? (
                  <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Section Images
                    </h3>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {sectionItem.images.map((image, i) => (
                        <div
                          key={i}
                          className="relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={fileUrl(image.thumbnailUrl || image.url)}
                            alt={image.alt ?? ""}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>
            ))
          )}
        </div>

        {/* Basic information */}
        <aside className="rounded-2xl border border-slate-200/70 bg-slate-50/60 p-5">
          <h2 className="text-base font-extrabold text-slate-900">
            Basic Information
          </h2>

          <div className="mt-4 space-y-3">
            <InfoCard label="Project Title">{localText(project.title)}</InfoCard>
            <InfoCard label="Description">
              <span className="leading-relaxed">
                {localText(project.description) || "—"}
              </span>
            </InfoCard>
            <InfoCard label="Category">{categoryName}</InfoCard>
            <InfoCard label="Author">{authorName}</InfoCard>
            <InfoCard label="Business">
              <span className="capitalize">{project.business}</span>
            </InfoCard>

            {project.coverImage?.url ? (
              <div className="rounded-xl border border-slate-200/70 bg-white p-4">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Cover Image
                </h3>
                <div className="relative mt-3 aspect-[16/10] w-full overflow-hidden rounded-lg bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={fileUrl(project.coverImage.url)}
                    alt={project.coverImage.alt ?? ""}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </aside>
      </div>

      <MuseumPreview
        project={showPreview ? project : null}
        onClose={() => setShowPreview(false)}
      />

      <ConfirmationModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleConfirmDelete}
        title="Delete From Museum?"
        message={
          <>
            You are about to delete{" "}
            <strong className="font-extrabold text-slate-900">
              {localText(project.title)}
            </strong>
            . Would you want to proceed with this?
          </>
        }
        confirmText="Delete Project"
      />

      <SuccessModal
        open={deleted}
        onClose={() => {
          setDeleted(false);
          router.push("/dashboard/move-museum");
        }}
        title="Project Deleted Successfully!"
        message={
          <>
            You have successfully deleted{" "}
            <strong className="font-extrabold text-slate-900">
              {localText(project.title)}
            </strong>
            .
          </>
        }
        buttonText="Okay"
      />
    </div>
  );
}

function InfoCard({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white p-4">
      <h3 className="text-sm font-extrabold text-slate-900">{label}</h3>
      <p className="mt-1.5 text-sm font-normal text-slate-700">{children}</p>
    </div>
  );
}
