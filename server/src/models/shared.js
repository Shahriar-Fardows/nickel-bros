import mongoose from 'mongoose';
import { localized } from '../utils/localized.js';

/** Reusable image/file pointer. Keeps the URL denormalised so reads need no populate. */
export const fileSchema = new mongoose.Schema(
  {
    media: { type: mongoose.Schema.Types.ObjectId, ref: 'Media' },
    url: { type: String, required: true },
    thumbnailUrl: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
);

export const seoSchema = new mongoose.Schema(
  {
    metaTitle: localized(),
    metaDescription: localized(),
    keywords: [{ type: String, trim: true }],
    ogImage: { type: String, default: '' },
    noIndex: { type: Boolean, default: false },
  },
  { _id: false }
);

export const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    province: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: 'Canada' },
    postalCode: { type: String, trim: true, default: '' },
    lat: { type: Number },
    lng: { type: Number },
  },
  { _id: false }
);

/** Applied to every content model so admin lists behave the same everywhere. */
export const baseContentFields = {
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
  isFeatured: { type: Boolean, default: false, index: true },
  order: { type: Number, default: 0 },
  publishedAt: { type: Date },
  seo: { type: seoSchema, default: () => ({}) },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
};

export const baseSchemaOptions = {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
};
