import mongoose from 'mongoose';
import { MEDIA_TYPES } from '../config/constants.js';
import { baseSchemaOptions } from './shared.js';

/** A file stored on this server under the uploads directory. */
const mediaSchema = new mongoose.Schema(
  {
    // relative to the uploads dir — e.g. "projects/2026/09/mars-bomber-a1b2c3.jpg"
    path: { type: String, required: true, unique: true },
    url: { type: String, required: true },

    thumbnailPath: { type: String, default: '' },
    thumbnailUrl: { type: String, default: '' },

    type: { type: String, enum: MEDIA_TYPES, default: 'image', index: true },
    mimeType: { type: String, default: '' },
    originalName: { type: String, default: '' },
    size: { type: Number, default: 0 },
    width: { type: Number },
    height: { type: Number },

    alt: { type: String, default: '' },
    folder: { type: String, default: 'general', index: true },
    tags: [{ type: String, trim: true }],
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseSchemaOptions
);

export default mongoose.model('Media', mediaSchema);
