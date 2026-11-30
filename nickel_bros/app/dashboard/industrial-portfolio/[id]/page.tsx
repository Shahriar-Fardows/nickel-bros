"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Edit3, ExternalLink, X } from "lucide-react";
import { ConfirmationModal, ModalSubject, SuccessModal } from "@/components/ui/ModalPopup";
import ListingQrCard from "@/components/ui/ListingQrCard";
import PortfolioSheetFlow, {
  PortfolioSheetRequest,
} from "@/components/portfolio/PortfolioSheetFlow";
import { api, ApiError, fileUrl } from "@/lib/api";
import { FileRef, Project, text as localText } from "@/lib/types";

/** Nickel Bros branch offices — printed on every portfolio sheet. */
const OFFICES = [
  {
    address: "Greater Vancouver — 13035 Lilley Drive, Maple Ridge, BC",
    phone: "1-866-813-9430",
  },
  {
    address: "Vancouver Island — 1990 Balsam Road, Nanaimo, BC",
    phone: "1-866-320-2268",
  },
  {
    address: "Washington — 10405 19th Ave SE, Everett, WA",
    phone: "1-866-920-2767",
  },
];

export default function IndustrialPortfolioDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const portfolioId = (params?.id as string) || "";

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Lightbox state
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // View Project Modal State
  const [showViewModal, setShowViewModal] = useState(false);

  // "Download Project" flow (photo picker -> sheet preview -> PDF).
  const [sheetRequest, setSheetRequest] = useState<PortfolioSheetRequest | null>(
    null
  );

  // Archive Modals state
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [showArchiveSuccessModal, setShowArchiveSuccessModal] = useState(false);

  useEffect(() => {
    if (!portfolioId) return;
    let cancelled = false;

    api
      .get<Project>(`/projects/${portfolioId}`)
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
  }, [portfolioId]);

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
          href="/dashboard/industrial-portfolio"
          className="text-sm font-semibold text-slate-900 underline underline-offset-4"
        >
          Back to the Industrial Portfolio
        </Link>
      </div>
    );
  }

  const projectTitle = localText(project.title);
  const coverImage = project.heroImage ?? project.thumbnail;
  const otherImages: FileRef[] = (project.gallery ?? []).filter(
    (image) => image.url !== coverImage?.url
  );

  // Every photo the sheet picker can offer for this project.
  const availableProjectImages = Array.from(
    new Set(
      [coverImage, ...otherImages]
        .filter((ref): ref is FileRef => Boolean(ref?.url))
        .map((ref) => fileUrl(ref.url))
    )
  );

  const publishedBy =
    typeof project.createdBy === "object" && project.createdBy
      ? project.createdBy.name
      : "—";

  const projectDate = project.year ? String(project.year) : "—";

  const openSheetFlow = (mode: "select" | "preview") =>
    setSheetRequest({
      mode,
      availableImages: availableProjectImages,
      data: {
        id: project._id,
        title: projectTitle,
        subtext: localText(project.excerpt) || localText(project.body),
        client: project.client || "",
        industry: project.sector || "",
        projectDates: projectDate,
        publishedBy,
        images: availableProjectImages.slice(0, 5),
      },
    });

  const handleConfirmArchive = async () => {
    setShowArchiveModal(false);
    try {
      await api.patch(`/projects/${project._id}`, { status: "archived" });
      setShowArchiveSuccessModal(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not archive the project."
      );
    }
  };

  /** The long description is rich text from the editor. */
  const descriptionHtml =
    localText(project.body) ||
    localText(project.solution) ||
    "<p>No description has been written for this project yet.</p>";

  const subtext = localText(project.excerpt);

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-sm text-slate-600 font-medium">
        <Link
          href="/dashboard/industrial-portfolio"
          className="hover:text-slate-900 transition-colors"
        >
          Industrial Portfolio
        </Link>
        <span>&gt;</span>
        <span className="text-[#fca311] font-semibold">Portfolio Details</span>
      </nav>

      {/* Main Title & Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {projectTitle}
          </h1>

          {/* Featured Badge Pill */}
          {project.isFeatured && (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold bg-emerald-50 text-emerald-600 border border-emerald-200">
              <span className="w-6 h-3.5 rounded-full bg-emerald-500 flex items-center p-0.5 justify-end">
                <span className="w-2.5 h-2.5 rounded-full bg-white"></span>
              </span>
              <span>Featured</span>
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <button
            onClick={() => openSheetFlow("select")}
            className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
          >
            Download Project
          </button>

          <button
            onClick={() => setShowViewModal(true)}
            className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
          >
            View Project
          </button>

          <button
            onClick={() => setShowArchiveModal(true)}
            className="px-5 py-2.5 bg-[#eef2ff] hover:bg-indigo-100 text-indigo-700 font-semibold text-xs sm:text-sm rounded-xl border border-indigo-100/60 shadow-2xs transition cursor-pointer"
          >
            Archive
          </button>

          <Link
            href={`/dashboard/industrial-portfolio/edit-project/${project._id}`}
            className="px-5 py-2.5 bg-[#fca311] hover:bg-[#e8950c] text-slate-900 font-bold text-xs sm:text-sm rounded-xl shadow-md transition duration-200 flex items-center gap-2 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit Project Details</span>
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

      {/* 2-Column Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (Span 2) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Portfolio Subtext & Specs Grid */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-6">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 mb-2">
                Portfolio subtext
              </h2>
              <p className="text-sm text-slate-800 leading-relaxed font-medium">
                {subtext || "No subtext has been written for this project yet."}
              </p>
            </div>

            {/* Inner Specs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SpecCard label="Client">{project.client || "—"}</SpecCard>
              <SpecCard label="Industry">{project.sector || "—"}</SpecCard>
              <SpecCard label="Project Date">{projectDate}</SpecCard>
              <SpecCard label="Published By">{publishedBy}</SpecCard>
            </div>
          </div>

          {/* Card 2: Project Description & Banner Image */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-6">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 mb-3">
                Project Description
              </h2>
              <div
                className="text-sm text-slate-800 leading-relaxed font-medium space-y-3 [&_a]:text-blue-600 [&_li]:ml-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: descriptionHtml }}
              />
            </div>

            {/* Banner Image */}
            {coverImage?.url ? (
              <div className="relative aspect-16/9 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fileUrl(coverImage.url)}
                  alt={coverImage.alt ?? ""}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Column (Span 1): Media Panels */}
        <div className="space-y-6">
          {/* Card 1: Main Cover Image */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Main Cover Image
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-medium">
                Click on image to view in full size
              </p>
            </div>

            {coverImage?.url ? (
              <div
                onClick={() => setSelectedImage(fileUrl(coverImage.url))}
                className="relative aspect-4/3 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer group"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fileUrl(coverImage.url)}
                  alt={coverImage.alt ?? ""}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              </div>
            ) : (
              <p className="py-8 text-center text-xs font-medium text-slate-500">
                No cover image uploaded yet.
              </p>
            )}
          </div>

          {/* Card 2: Other Images */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Other Images</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-medium">
                Click on images to view in full size
              </p>
            </div>

            {otherImages.length === 0 ? (
              <p className="py-8 text-center text-xs font-medium text-slate-500">
                No gallery photos uploaded yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {otherImages.map((image, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedImage(fileUrl(image.url))}
                    className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer group"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={fileUrl(image.thumbnailUrl || image.url)}
                      alt={image.alt ?? ""}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 3: Listing Videos */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Listing Videos
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-medium">
                Click on link to view video
              </p>
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-1.5">
                Video link
              </span>
              <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-sm text-slate-700 truncate pr-2 font-medium">
                  {project.videoUrl || "No video link added"}
                </span>
                {project.videoUrl ? (
                  <a
                    href={project.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-700 hover:text-indigo-600 transition shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* VIEW PROJECT PREVIEW MODAL */}
      {showViewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-5xl w-full shadow-2xl space-y-6 relative my-auto max-h-[90vh] overflow-y-auto border border-slate-100">
            {/* Top Bar */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Industrial Portfolio Preview
              </h2>
              <button
                onClick={() => setShowViewModal(false)}
                className="px-5 py-2 bg-[#e2e8f0]/70 hover:bg-[#cbd5e1] text-[#334155] font-semibold text-xs rounded-xl transition cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Title Section */}
            <div>
              <span className="text-xs text-slate-500 font-normal block mb-0.5">
                Portfolio Name:
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900">
                {projectTitle}
              </h3>
            </div>

            {/* Hero Banner Photo */}
            {coverImage?.url ? (
              <div className="relative aspect-21/9 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fileUrl(coverImage.url)}
                  alt={coverImage.alt ?? ""}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}

            {/* Portfolio Subtext Box */}
            <div className="bg-slate-50/70 rounded-2xl p-6 border border-slate-200/80 space-y-5">
              <div>
                <h4 className="text-base font-extrabold text-slate-900 mb-2">
                  Portfolio subtext
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                  {subtext || "—"}
                </p>
              </div>

              {/* 2-Column Specs Grid Inside Box */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <PreviewSpec label="Client">{project.client || "—"}</PreviewSpec>
                <PreviewSpec label="Industry">
                  {project.sector || "—"}
                </PreviewSpec>
                <PreviewSpec label="Project Date">{projectDate}</PreviewSpec>
                <PreviewSpec label="Published By">{publishedBy}</PreviewSpec>
              </div>
            </div>

            {/* Project Description Box */}
            <div className="bg-slate-50/70 rounded-2xl p-6 border border-slate-200/80 space-y-4">
              <h4 className="text-base font-extrabold text-slate-900">
                Project Description
              </h4>
              <div
                className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal space-y-3 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: descriptionHtml }}
              />
            </div>

            {/* Project Photos */}
            {(coverImage?.url || otherImages.length > 0) && (
              <div className="space-y-3">
                <h4 className="text-base font-extrabold text-slate-900">
                  Project Photos
                </h4>

                {coverImage?.url ? (
                  <div className="relative aspect-16/9 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={fileUrl(coverImage.url)}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : null}

                {otherImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {otherImages.map((image, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={fileUrl(image.thumbnailUrl || image.url)}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Listing Video */}
            {project.videoUrl && (
              <div className="space-y-3">
                <h4 className="text-base font-extrabold text-slate-900">
                  Listing Videos
                </h4>
                <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-xs sm:text-sm text-slate-700 truncate pr-2 font-medium">
                    {project.videoUrl}
                  </span>
                  <a
                    href={project.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-700 hover:text-indigo-600 transition shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            )}

            {/* Contact Information */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h4 className="text-base font-extrabold text-slate-900 pt-4">
                Contact Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                {OFFICES.map((office) => (
                  <div key={office.phone} className="space-y-1">
                    <span className="block text-slate-600 font-normal leading-snug">
                      {office.address}
                    </span>
                    <span className="block font-mono text-xs font-bold tracking-tight text-[#fca311]">
                      {office.phone}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Scan to view full listing */}
            <div className="pt-4 border-t border-slate-100">
              <ListingQrCard
                path={`/dashboard/industrial-portfolio/${project._id}`}
              />
            </div>
          </div>
        </div>
      )}

      {/* Shared photo-picker -> sheet preview -> PDF flow */}
      <PortfolioSheetFlow
        request={sheetRequest}
        onClose={() => setSheetRequest(null)}
      />

      {/* LIGHTBOX MODAL */}
      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200 cursor-zoom-out"
        >
          <div className="relative max-w-4xl w-full max-h-[85vh] rounded-2xl overflow-hidden shadow-2xl bg-black flex items-center justify-center">
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 text-white bg-black/50 hover:bg-black/80 p-2 rounded-full transition-colors z-10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedImage}
              alt="Full size preview"
              className="w-full h-full object-contain max-h-[85vh]"
            />
          </div>
        </div>
      )}

      <ConfirmationModal
        open={showArchiveModal}
        onClose={() => setShowArchiveModal(false)}
        onConfirm={handleConfirmArchive}
        title="Archive Portfolio?"
        message={
          <>
            You are about to archive{" "}
            <ModalSubject>{projectTitle}</ModalSubject>. It comes off the live
            site until you publish it again.
          </>
        }
        confirmText="Archive Project"
      />

      <SuccessModal
        open={showArchiveSuccessModal}
        onClose={() => {
          setShowArchiveSuccessModal(false);
          router.push("/dashboard/industrial-portfolio");
        }}
        title="Portfolio Archived Successfully!"
        message="This industrial portfolio has been moved to archived."
        buttonText="Okay"
      />
    </div>
  );
}

function SpecCard({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-4 bg-slate-50/80 border border-slate-200 rounded-xl space-y-1">
      <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
        {label}
      </span>
      <span className="text-sm font-bold text-slate-900">{children}</span>
    </div>
  );
}

function PreviewSpec({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-4 bg-white border border-slate-100 rounded-xl space-y-1">
      <span className="text-xs text-slate-500 font-normal block">{label}</span>
      <span className="text-xs sm:text-sm font-bold text-slate-900">
        {children}
      </span>
    </div>
  );
}
