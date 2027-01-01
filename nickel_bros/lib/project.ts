import {
  ProjectEditorValue,
  emptyProjectValue,
} from "@/components/portfolio/ProjectEditorForm";
import { ContentStatus, Project, text as localText, toLocalized } from "./types";

/** Server document -> the portfolio form's own state. */
export function projectToEditorValue(project: Project): ProjectEditorValue {
  return {
    ...emptyProjectValue(),
    title: localText(project.title),
    subtext: localText(project.excerpt),
    description: localText(project.body),
    benefits: localText(project.result),
    challenge: localText(project.challenge),
    solution: localText(project.solution),
    sector: project.sector ?? "",
    expertise: project.expertise ?? "",
    client: project.client ?? "",
    bannerTagId:
      typeof project.bannerTag === "object" && project.bannerTag
        ? project.bannerTag._id
        : (project.bannerTag ?? ""),
    additionalInfo: localText(project.additionalInfo),
    youtubeLink: project.videoUrl ?? "",
    year: project.year ? String(project.year) : "",
    customFields: (project.customFields ?? []).map((row, index) => ({
      id: `${index}`,
      label: row.label,
      value: row.value,
    })),
    featuredImage: project.heroImage
      ? [project.heroImage]
      : project.thumbnail
        ? [project.thumbnail]
        : [],
    gallery: project.gallery ?? [],
  };
}

/**
 * Portfolio form state -> the body `POST`/`PATCH /projects` expects.
 *
 * `status` is passed in rather than derived: the two save buttons ("Save
 * Portfolio" and "Save to drafts") differ only in that field.
 */
export function editorValueToProjectPayload(
  value: ProjectEditorValue,
  status: ContentStatus
) {
  const year = Number.parseInt(value.year, 10);
  const featured = value.featuredImage[0];

  return {
    title: toLocalized(value.title.trim()),
    excerpt: toLocalized(value.subtext.trim()),
    body: toLocalized(value.description),
    result: toLocalized(value.benefits),
    challenge: toLocalized(value.challenge),
    solution: toLocalized(value.solution),
    division: "industrial" as const,
    status,
    sector: value.sector.trim(),
    expertise: value.expertise.trim(),
    client: value.client.trim(),
    bannerTag: value.bannerTagId || undefined,
    additionalInfo: toLocalized(value.additionalInfo.trim()),
    videoUrl: value.youtubeLink.trim(),
    year: Number.isFinite(year) ? year : undefined,
    customFields: value.customFields
      .filter((row) => row.label.trim() || row.value.trim())
      .map((row) => ({ label: row.label.trim(), value: row.value.trim() })),
    // The featured photo is both the hero and the list thumbnail.
    heroImage: featured,
    thumbnail: featured,
    gallery: value.gallery,
  };
}
