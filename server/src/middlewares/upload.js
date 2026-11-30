import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const UPLOAD_DIR = path.resolve(env.upload.dir);
export const TMP_DIR = path.join(UPLOAD_DIR, 'tmp');

fs.mkdirSync(TMP_DIR, { recursive: true });

const ALLOWED = {
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
  document: ['application/pdf'],
};
const ALL_ALLOWED = Object.values(ALLOWED).flat();

export const mediaTypeOf = (mimetype) => {
  if (ALLOWED.image.includes(mimetype)) return 'image';
  if (ALLOWED.video.includes(mimetype)) return 'video';
  return 'document';
};

/** `photo (1).JPG` -> `photo-1` */
export const safeBaseName = (originalName) =>
  path
    .basename(originalName, path.extname(originalName))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'file';

/**
 * Everything lands in uploads/tmp first; the controller decides the final
 * folder once the whole multipart body (including the `folder` field) is parsed.
 */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, TMP_DIR),
  filename: (req, file, cb) => {
    const suffix = crypto.randomBytes(6).toString('hex');
    cb(null, `${safeBaseName(file.originalname)}-${suffix}${path.extname(file.originalname).toLowerCase()}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: env.upload.maxFileMb * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALL_ALLOWED.includes(file.mimetype)) {
      return cb(ApiError.badRequest(`Unsupported file type: ${file.mimetype}`));
    }
    cb(null, true);
  },
});
