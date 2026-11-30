import mongoose from 'mongoose';
import { HOUSE_STATUS } from '../config/constants.js';
import { localized, localizedRich } from '../utils/localized.js';
import { withSlug } from '../utils/slug.js';
import { baseContentFields, baseSchemaOptions, fileSchema, addressSchema } from './shared.js';

/** One free-form spec row an editor adds to a single listing. */
const customFieldSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: '' },
    value: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

/** Home-sales listing: a building available to be bought and relocated. */
const houseSchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, unique: true, index: true },
    excerpt: localized(),
    description: localizedRich(),

    price: { type: Number, required: true, min: 0, index: true },
    currency: { type: String, default: 'CAD' },
    priceNote: localized(),

    houseStatus: { type: String, enum: HOUSE_STATUS, default: 'available', index: true },

    // specs
    bedrooms: { type: Number, default: 0 },
    bathrooms: { type: Number, default: 0 },
    squareFeet: { type: Number, default: 0 },
    yearBuilt: { type: Number },
    stories: { type: Number, default: 1 },
    foundationType: { type: String, default: '' },
    buildingType: { type: String, default: 'house' }, // house | duplex | commercial | modular

    /**
     * The spec sheet the sales team prints. Free text rather than enums —
     * every relocated building describes its own materials differently.
     */
    specs: {
      dimensions: { type: String, trim: true, default: '' },
      style: { type: String, trim: true, default: '' },
      floors: { type: String, trim: true, default: '' },
      windows: { type: String, trim: true, default: '' },
      heatType: { type: String, trim: true, default: '' },
      roof: { type: String, trim: true, default: '' },
      exterior: { type: String, trim: true, default: '' },
    },

    /** Extra label/value rows an editor adds for one listing only. */
    customFields: [customFieldSchema],

    /** Delivery/pricing caveats shown under the spec sheet. */
    additionalInfo: localized(),

    // where it is now (pickup) — drives the delivery estimate
    currentLocation: { type: addressSchema, default: () => ({}) },
    /** Which Nickel Bros office handles this listing. */
    localOffice: { type: String, trim: true, default: '' },
    /** Coloured ribbon shown on the listing card — see the BannerTag model. */
    bannerTag: { type: mongoose.Schema.Types.ObjectId, ref: 'BannerTag' },
    region: { type: String, trim: true, index: true }, // e.g. "bc-lower-mainland"
    availableFrom: { type: Date },
    mustMoveBy: { type: Date },

    // media
    thumbnail: { type: fileSchema },
    gallery: [fileSchema],
    videoUrl: { type: String, default: '' },
    tourUrl: { type: String, default: '' },
    floorPlan: { type: fileSchema },
    documents: [fileSchema],

    // marketing
    tags: [{ type: String, trim: true }],
    audience: { type: String, enum: ['buyer', 'developer', 'both'], default: 'both', index: true },
    savedFromDemolition: { type: Boolean, default: true },
    estimatedCo2Saved: { type: Number, default: 0 }, // tonnes, used on the developer page
    viewCount: { type: Number, default: 0 },

    ...baseContentFields,
  },
  baseSchemaOptions
);

withSlug(houseSchema, 'title.en');

houseSchema.index({ 'title.en': 'text', 'excerpt.en': 'text', region: 'text' });
houseSchema.index({ status: 1, houseStatus: 1, price: 1 });

export default mongoose.model('House', houseSchema);
