import mongoose from 'mongoose';
import { DIVISIONS } from '../config/constants.js';
import { localized } from '../utils/localized.js';
import { baseContentFields, baseSchemaOptions, fileSchema } from './shared.js';

const testimonialSchema = new mongoose.Schema(
  {
    authorName: { type: String, required: true, trim: true },
    authorTitle: { type: String, default: '' },
    company: { type: String, default: '' },
    quote: localized({ required: true }),
    rating: { type: Number, min: 1, max: 5, default: 5 },
    division: { type: String, enum: DIVISIONS, default: 'both', index: true },
    avatar: { type: fileSchema },
    relatedProject: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    ...baseContentFields,
  },
  baseSchemaOptions
);

export default mongoose.model('Testimonial', testimonialSchema);
