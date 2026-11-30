import mongoose from 'mongoose';
import { DIVISIONS } from '../config/constants.js';
import { localized, localizedRich } from '../utils/localized.js';
import { withSlug } from '../utils/slug.js';
import { baseContentFields, baseSchemaOptions, fileSchema } from './shared.js';

/** One free-form spec row an editor adds to a single project. */
const customFieldSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: '' },
    value: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

/** Industrial case study / flagship project (Mars Bomber, Navy Submarines, ...). */
const projectSchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, unique: true, index: true },
    client: { type: String, trim: true, default: '' },
    division: { type: String, enum: DIVISIONS, default: 'industrial', index: true },

    // short + visual: problem / solution / client
    challenge: localizedRich(),
    solution: localizedRich(),
    result: localizedRich(),
    excerpt: localized(),
    /** Long-form project description shown on the portfolio detail page. */
    body: localizedRich(),

    // quick facts shown as stat chips
    stats: [
      {
        _id: false,
        label: localized(),
        value: { type: String, default: '' },
      },
    ],

    weightTons: { type: Number },
    year: { type: Number, index: true },
    location: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
    durationText: { type: String, default: '' },

    services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    equipment: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Equipment' }],
    sector: { type: String, trim: true, index: true }, // ports, mining, aerospace, marine...
    /** The Nickel Bros capability the project showcases (jack & slide, barge...). */
    expertise: { type: String, trim: true, default: '' },

    /** Delivery caveats and notes printed under the portfolio sheet. */
    additionalInfo: localized(),
    /** Extra label/value rows an editor adds for one project only. */
    customFields: [customFieldSchema],
    /** Coloured ribbon shown on the portfolio card — see the BannerTag model. */
    bannerTag: { type: mongoose.Schema.Types.ObjectId, ref: 'BannerTag' },

    isFlagship: { type: Boolean, default: false, index: true },

    thumbnail: { type: fileSchema },
    heroImage: { type: fileSchema },
    gallery: [fileSchema],
    videoUrl: { type: String, default: '' },
    caseStudyPdf: { type: fileSchema },

    tags: [{ type: String, trim: true }],
    ...baseContentFields,
  },
  baseSchemaOptions
);

withSlug(projectSchema, 'title.en');
projectSchema.index({ 'title.en': 'text', client: 'text', sector: 'text' });

export default mongoose.model('Project', projectSchema);
