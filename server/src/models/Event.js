import mongoose from 'mongoose';
import { localized, localizedRich } from '../utils/localized.js';
import { withSlug } from '../utils/slug.js';
import { baseContentFields, baseSchemaOptions, fileSchema, addressSchema } from './shared.js';

/** Upcoming major move, house-move tour, storage-lot tour or workshop. */
const eventSchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, unique: true, index: true },
    excerpt: localized(),
    description: localizedRich(),

    eventType: {
      type: String,
      enum: ['major_move', 'house_tour', 'lot_tour', 'workshop', 'trade_show'],
      default: 'major_move',
      index: true,
    },

    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date },
    timezone: { type: String, default: 'America/Vancouver' },
    location: { type: addressSchema, default: () => ({}) },
    isOnline: { type: Boolean, default: false },

    registrationUrl: { type: String, default: '' },
    capacity: { type: Number },

    thumbnail: { type: fileSchema },
    gallery: [fileSchema],
    relatedProject: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    ...baseContentFields,
  },
  baseSchemaOptions
);

withSlug(eventSchema, 'title.en');

export default mongoose.model('Event', eventSchema);
