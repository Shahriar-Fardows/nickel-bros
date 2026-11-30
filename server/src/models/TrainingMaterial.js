import mongoose from 'mongoose';
import { localized } from '../utils/localized.js';
import { withSlug } from '../utils/slug.js';
import { baseSchemaOptions, fileSchema, baseContentFields } from './shared.js';

/**
 * Onboarding material staff work through before they get publish rights.
 * A record is either an uploaded document/video (`file`) or an embedded
 * video link — the admin list splits them by `type`.
 */
const trainingMaterialSchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, unique: true, index: true },
    description: localized(),
    type: {
      type: String,
      enum: ['document', 'video'],
      default: 'document',
      index: true,
    },
    file: { type: fileSchema },
    /** Embedded player URL, used when there is no uploaded file. */
    videoUrl: { type: String, trim: true, default: '' },
    thumbnail: { type: fileSchema },
    /** Bytes, mirrored from the upload so the list can show a size. */
    fileSize: { type: Number, default: 0, min: 0 },
    ...baseContentFields,
  },
  baseSchemaOptions
);

withSlug(trainingMaterialSchema, 'title.en');

export default mongoose.model('TrainingMaterial', trainingMaterialSchema);
