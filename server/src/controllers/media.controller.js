import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/response.js';
import { ApiFeatures } from '../utils/apiFeatures.js';
import Media from '../models/Media.js';
import { storeUploadedFile, removeStoredFile } from '../utils/storage.js';

export const uploadMedia = asyncHandler(async (req, res) => {
  const files = req.files?.length ? req.files : [req.file].filter(Boolean);
  if (!files.length) throw ApiError.badRequest('No file uploaded');

  const tags = req.body.tags
    ? String(req.body.tags)
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean)
    : [];

  const docs = [];
  for (const file of files) {
    const stored = await storeUploadedFile(req, file);
    docs.push(
      await Media.create({
        ...stored,
        alt: req.body.alt || '',
        tags,
        uploadedBy: req.user?._id,
      })
    );
  }

  return sendResponse(res, {
    statusCode: 201,
    message: `${docs.length} file(s) uploaded`,
    data: docs,
  });
});

export const getMediaList = asyncHandler(async (req, res) => {
  const features = new ApiFeatures(Media.find(), req.query, {
    searchFields: ['originalName', 'alt', 'folder', 'tags'],
  })
    .filter()
    .search()
    .sort()
    .limitFields()
    .paginate();

  const [docs, total] = await Promise.all([
    features.query,
    Media.countDocuments(features.filterObject),
  ]);

  return sendResponse(res, { data: docs, meta: features.buildMeta(total) });
});

/** GET /media/folders — folder list with counts, for the library sidebar. */
export const getFolders = asyncHandler(async (req, res) => {
  const folders = await Media.aggregate([
    { $group: { _id: '$folder', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  return sendResponse(res, {
    data: folders.map((row) => ({ folder: row._id, count: row.count })),
  });
});

export const updateMedia = asyncHandler(async (req, res) => {
  const { alt, folder, tags } = req.body;
  const doc = await Media.findByIdAndUpdate(
    req.params.id,
    { alt, folder, tags },
    { new: true, runValidators: true }
  );
  if (!doc) throw ApiError.notFound('Media not found');

  return sendResponse(res, { message: 'Media updated', data: doc });
});

export const deleteMedia = asyncHandler(async (req, res) => {
  const doc = await Media.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Media not found');

  await removeStoredFile(doc.path);
  await removeStoredFile(doc.thumbnailPath);
  await doc.deleteOne();

  return sendResponse(res, { message: 'Media deleted', data: { id: req.params.id } });
});
