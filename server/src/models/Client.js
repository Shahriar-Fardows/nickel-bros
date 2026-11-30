import mongoose from 'mongoose';
import { DIVISIONS } from '../config/constants.js';
import { localized } from '../utils/localized.js';
import { baseContentFields, baseSchemaOptions, fileSchema } from './shared.js';

/**
 * Logo strip entries — clients (Boeing, PCL, Kiewit...) and relationship
 * partners (Ministry of Transport, Indigenous nations, communities).
 */
const clientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    kind: {
      type: String,
      enum: ['client', 'partner', 'community', 'certification'],
      default: 'client',
      index: true,
    },
    division: { type: String, enum: DIVISIONS, default: 'both', index: true },
    logo: { type: fileSchema, required: true },
    logoLight: { type: fileSchema }, // for the dark industrial sections
    website: { type: String, default: '' },
    description: localized(),
    ...baseContentFields,
  },
  baseSchemaOptions
);

export default mongoose.model('Client', clientSchema);
