import mongoose from 'mongoose';
import { DIVISIONS } from '../config/constants.js';
import { localized, localizedRich } from '../utils/localized.js';
import { withSlug } from '../utils/slug.js';
import { baseContentFields, baseSchemaOptions, fileSchema } from './shared.js';

/**
 * A service offering. `journeyStage` places it on the "factory to foundation"
 * timeline; `parent` allows a two-level service tree.
 */
const serviceSchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, unique: true, index: true },
    shortDescription: localized(),
    description: localizedRich(),

    division: { type: String, enum: DIVISIONS, default: 'industrial', index: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', default: null, index: true },

    // factory-to-foundation journey
    journeyStage: { type: Number, default: 0, index: true },
    journeyStageLabel: localized(),

    // pre-execution offerings (consulting, feasibility, planning) get surfaced separately
    isConsulting: { type: Boolean, default: false, index: true },

    icon: { type: String, default: '' },
    thumbnail: { type: fileSchema },
    heroImage: { type: fileSchema },
    gallery: [fileSchema],

    bullets: [
      {
        _id: false,
        text: localized(),
      },
    ],

    relatedProjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Project' }],
    ...baseContentFields,
  },
  baseSchemaOptions
);

withSlug(serviceSchema, 'title.en');

export default mongoose.model('Service', serviceSchema);
