import mongoose from 'mongoose';
import { DIVISIONS } from '../config/constants.js';
import { localized, localizedRich } from '../utils/localized.js';
import { withSlug } from '../utils/slug.js';
import { baseContentFields, baseSchemaOptions, fileSchema } from './shared.js';

/** Blog / news / insight article. */
const postSchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, unique: true, index: true },
    excerpt: localized(),
    content: localizedRich(),

    division: { type: String, enum: DIVISIONS, default: 'both', index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', index: true },
    tags: [{ type: String, trim: true }],

    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorName: { type: String, default: '' },

    thumbnail: { type: fileSchema },
    heroImage: { type: fileSchema },
    gallery: [fileSchema],

    readingMinutes: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    ...baseContentFields,
  },
  baseSchemaOptions
);

withSlug(postSchema, 'title.en');
postSchema.index({ 'title.en': 'text', 'excerpt.en': 'text' });

export default mongoose.model('Post', postSchema);
