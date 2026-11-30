import mongoose from 'mongoose';
import { localized } from '../utils/localized.js';
import { withSlug } from '../utils/slug.js';
import { baseSchemaOptions, fileSchema, baseContentFields } from './shared.js';
import { DIVISIONS } from '../config/constants.js';

/**
 * One numbered block of a museum article: a heading, a paragraph and its own
 * image strip. Editors add as many as the story needs, so this is a subdocument
 * rather than a fixed set of fields.
 */
const museumSectionSchema = new mongoose.Schema(
  {
    header: localized(),
    paragraph: localized(),
    images: [fileSchema],
  },
  { _id: false }
);

/**
 * Move Museum entry — editorial coverage of a completed move (house tours,
 * storage lot tours, workshops, major-move announcements).
 *
 * Kept apart from Post because the body is section-structured rather than one
 * rich-text field, and because the museum is browsed by business division.
 */
const museumProjectSchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, unique: true, index: true },
    description: localized(),
    /** Rich text from the editor, used when the entry has no sections. */
    body: localized(),
    business: { type: String, enum: DIVISIONS, default: 'residential', index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorName: { type: String, trim: true, default: '' },
    coverImage: { type: fileSchema },
    sections: { type: [museumSectionSchema], default: [] },
    tags: [{ type: String, trim: true }],
    ...baseContentFields,
  },
  baseSchemaOptions
);

withSlug(museumProjectSchema, 'title.en');

export default mongoose.model('MuseumProject', museumProjectSchema);
