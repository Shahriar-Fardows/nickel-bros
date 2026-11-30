import {
  MuseumEditorValue,
  emptyMuseumValue,
} from "@/components/museum/MuseumEditorForm";
import {
  ContentStatus,
  MuseumProject,
  text as localText,
  toLocalized,
} from "./types";

/** Server document -> the editor form's own state. */
export function museumToEditorValue(
  project: MuseumProject
): MuseumEditorValue {
  return {
    ...emptyMuseumValue(),
    title: localText(project.title),
    content: localText(project.body),
    description: localText(project.description),
    visibility: project.status === "published" ? "Visible" : "Hidden",
    business: project.business ?? "residential",
    authorId:
      typeof project.author === "object" && project.author
        ? project.author._id
        : (project.author ?? ""),
    categoryId:
      typeof project.category === "object" && project.category
        ? project.category._id
        : (project.category ?? ""),
    tag: project.tags?.[0] ?? "",
    coverImage: project.coverImage ? [project.coverImage] : [],
    sections: (project.sections ?? []).map((section) => ({
      header: localText(section.header),
      paragraph: localText(section.paragraph),
      images: section.images ?? [],
    })),
  };
}

/** Editor form state -> the body `POST`/`PATCH /museum-projects` expects. */
export function editorValueToPayload(value: MuseumEditorValue) {
  return {
    title: toLocalized(value.title.trim()),
    body: toLocalized(value.content),
    description: toLocalized(value.description.trim()),
    business: value.business,
    status: (value.visibility === "Visible"
      ? "published"
      : "draft") as ContentStatus,
    coverImage: value.coverImage[0] ?? undefined,
    author: value.authorId || undefined,
    category: value.categoryId || undefined,
    tags: value.tag ? [value.tag] : [],
    sections: value.sections.map((section) => ({
      header: toLocalized(section.header),
      paragraph: toLocalized(section.paragraph),
      images: section.images,
    })),
  };
}
