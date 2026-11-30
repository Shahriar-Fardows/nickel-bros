import mongoose from 'mongoose';
import { LEAD_STATUS, LEAD_TYPES, DIVISIONS } from '../config/constants.js';
import { baseSchemaOptions } from './shared.js';

/** Every inbound form submission — contact, quote request, house inquiry. */
const leadSchema = new mongoose.Schema(
  {
    type: { type: String, enum: LEAD_TYPES, default: 'general', index: true },
    division: { type: String, enum: DIVISIONS, default: 'both', index: true },

    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, default: '' },
    company: { type: String, trim: true, default: '' },
    message: { type: String, default: '' },

    // house inquiry context
    house: { type: mongoose.Schema.Types.ObjectId, ref: 'House' },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
    deliveryPostalCode: { type: String, trim: true, default: '' },
    estimateSnapshot: { type: mongoose.Schema.Types.Mixed },

    // admin workflow
    status: { type: String, enum: LEAD_STATUS, default: 'new', index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: [
      {
        text: String,
        author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        createdAt: { type: Date, default: Date.now },
      },
    ],

    // attribution
    source: { type: String, default: 'website' },
    pageUrl: { type: String, default: '' },
    utm: { type: mongoose.Schema.Types.Mixed },
    ipAddress: { type: String, default: '' },
  },
  baseSchemaOptions
);

leadSchema.index({ createdAt: -1 });

export default mongoose.model('Lead', leadSchema);
