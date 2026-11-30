import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { env } from '../config/env.js';
import { UPLOAD_DIR, mediaTypeOf, safeBaseName } from '../middlewares/upload.js';

const THUMB_SEGMENT = 'thumb';

/** uploads/<folder>/<YYYY>/<MM> — keeps directories small as the library grows. */
const targetDir = (folder) => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return path.join(safeBaseName(folder || 'general'), String(now.getFullYear()), month);
};

/** Absolute origin for file URLs: PUBLIC_URL in production, the request origin locally. */
export const originOf = (req) => env.publicUrl || `${req.protocol}://${req.get('host')}`;

export const urlFor = (req, relativePath) =>
  `${originOf(req)}/uploads/${relativePath.split(path.sep).join('/')}`;

/**
 * Moves a freshly uploaded temp file into its final folder and, for raster
 * images, records the real dimensions and writes a webp thumbnail beside it.
 */
export const storeUploadedFile = async (req, file) => {
  const type = mediaTypeOf(file.mimetype);
  const relativeDir = targetDir(req.body.folder);
  const absoluteDir = path.join(UPLOAD_DIR, relativeDir);
  await fs.mkdir(absoluteDir, { recursive: true });

  const relativePath = path.join(relativeDir, file.filename);
  const absolutePath = path.join(UPLOAD_DIR, relativePath);
  await fs.rename(file.path, absolutePath);

  const result = {
    path: relativePath,
    url: urlFor(req, relativePath),
    type,
    mimeType: file.mimetype,
    originalName: file.originalname,
    size: file.size,
    folder: safeBaseName(req.body.folder || 'general'),
  };

  // SVG has no raster dimensions worth resizing, and video/PDF are left alone.
  if (type !== 'image' || file.mimetype === 'image/svg+xml') return result;

  try {
    const image = sharp(absolutePath, { failOn: 'none' });
    const meta = await image.metadata();
    result.width = meta.width;
    result.height = meta.height;

    if (meta.width > env.upload.thumbnailWidth) {
      const thumbDir = path.join(absoluteDir, THUMB_SEGMENT);
      await fs.mkdir(thumbDir, { recursive: true });

      const thumbName = `${path.basename(file.filename, path.extname(file.filename))}.webp`;
      const thumbRelative = path.join(relativeDir, THUMB_SEGMENT, thumbName);

      await image
        .resize({ width: env.upload.thumbnailWidth, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(path.join(UPLOAD_DIR, thumbRelative));

      result.thumbnailPath = thumbRelative;
      result.thumbnailUrl = urlFor(req, thumbRelative);
    }
  } catch (err) {
    // A corrupt image should not fail the whole upload — it is stored as-is.
    console.warn(`Could not process image ${file.filename}: ${err.message}`);
  }

  return result;
};

/** Deletes a stored file (and its thumbnail), refusing anything outside uploads/. */
export const removeStoredFile = async (relativePath) => {
  if (!relativePath) return;

  const absolutePath = path.resolve(UPLOAD_DIR, relativePath);
  if (!absolutePath.startsWith(UPLOAD_DIR + path.sep)) return;

  await fs.unlink(absolutePath).catch(() => {});
};
