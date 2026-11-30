import mongoose from 'mongoose';
import { localized } from '../utils/localized.js';
import { withSlug } from '../utils/slug.js';
import { baseSchemaOptions } from './shared.js';

const HEX = /^#([0-9a-fA-F]{6})$/;

const colour = (fallback) => ({
  type: String,
  trim: true,
  uppercase: true,
  default: fallback,
  validate: {
    validator: (value) => HEX.test(value),
    message: 'Colour must be a 6-digit hex value like #FCA311',
  },
});

/**
 * Badge shown on a house listing card ("New Arrival", "Reduced Price").
 * The admin picks both colours, so the pill is stored ready to render.
 */
const bannerTagSchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, unique: true, index: true },
    buttonColour: colour('#FCA311'),
    /** 0-100. Kept separate from the hex so the picker round-trips exactly. */
    buttonAlpha: { type: Number, min: 0, max: 100, default: 100 },
    textColour: colour('#0F172A'),
    textAlpha: { type: Number, min: 0, max: 100, default: 100 },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  baseSchemaOptions
);

withSlug(bannerTagSchema, 'title.en');

export default mongoose.model('BannerTag', bannerTagSchema);
