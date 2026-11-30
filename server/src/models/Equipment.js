import mongoose from 'mongoose';
import { localized, localizedRich } from '../utils/localized.js';
import { withSlug } from '../utils/slug.js';
import { baseContentFields, baseSchemaOptions, fileSchema } from './shared.js';

/** Fleet item — dollies, jacks, barges, trailers. */
const equipmentSchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, unique: true, index: true },
    category: { type: String, trim: true, index: true }, // dolly | jack | barge | trailer | crane
    shortDescription: localized(),
    description: localizedRich(),

    // "what makes this piece different" — the dollies-not-SPMT differentiator
    differentiator: localized(),

    capacityTons: { type: Number },
    quantity: { type: Number, default: 1 },
    specs: [
      {
        _id: false,
        label: localized(),
        value: { type: String, default: '' },
      },
    ],

    thumbnail: { type: fileSchema },
    gallery: [fileSchema],
    ...baseContentFields,
  },
  baseSchemaOptions
);

withSlug(equipmentSchema, 'title.en');

export default mongoose.model('Equipment', equipmentSchema);
