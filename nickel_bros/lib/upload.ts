import { api } from "./api";
import { FileRef, MediaAsset } from "./types";

/**
 * Push files through `POST /media` and hand back the stored assets. The
 * endpoint takes a `files` array, so one request covers a whole selection.
 */
export async function uploadFiles(
  files: File[],
  options: { alt?: string } = {}
): Promise<MediaAsset[]> {
  if (!files.length) return [];

  const form = new FormData();
  files.forEach((file) => form.append("files", file));
  if (options.alt) form.append("alt", options.alt);

  return api.post<MediaAsset[]>("/media", form);
}

/** Content models store a `FileRef`, not a whole media document. */
export function toFileRef(asset: MediaAsset, alt = ""): FileRef {
  return {
    media: asset._id,
    url: asset.url,
    thumbnailUrl: asset.thumbnailUrl,
    alt: alt || asset.alt || "",
  };
}

/** Upload one file and get back the `FileRef` a content model expects. */
export async function uploadFileRef(
  file: File,
  alt = ""
): Promise<FileRef | null> {
  const [asset] = await uploadFiles([file], { alt });
  return asset ? toFileRef(asset, alt) : null;
}
