import mongoose from 'mongoose';
import { localized } from '../utils/localized.js';
import { baseContentFields, baseSchemaOptions, addressSchema, fileSchema } from './shared.js';

/** Office / yard / storage lot, with the local phone number for the contact page. */
const locationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    kind: {
      type: String,
      enum: ['office', 'yard', 'storage_lot'],
      default: 'office',
      index: true,
    },
    address: { type: addressSchema, default: () => ({}) },
    phone: { type: String, trim: true, default: '' },
    tollFree: { type: String, trim: true, default: '' },
    email: { type: String, lowercase: true, trim: true, default: '' },
    openingHours: localized(),
    mapEmbedUrl: { type: String, default: '' },
    image: { type: fileSchema },
    ...baseContentFields,
  },
  baseSchemaOptions
);

export default mongoose.model('Location', locationSchema);
