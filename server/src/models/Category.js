import mongoose from 'mongoose';
import { localized } from '../utils/localized.js';
import { withSlug } from '../utils/slug.js';
import { baseSchemaOptions } from './shared.js';

/** Shared taxonomy. `type` keeps blog / project / event terms apart. */
const categorySchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, unique: true, index: true },
    description: localized(),
    type: {
      type: String,
      enum: ['post', 'project', 'event', 'house'],
      default: 'post',
      index: true,
    },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions
);

withSlug(categorySchema, 'title.en');

export default mongoose.model('Category', categorySchema);
