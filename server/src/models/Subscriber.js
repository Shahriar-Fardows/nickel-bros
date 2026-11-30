import mongoose from 'mongoose';
import crypto from 'node:crypto';
import { baseSchemaOptions } from './shared.js';

/**
 * Newsletter list. `regions` drives the "notify me when a home is listed
 * near me" automation; `interests` splits industrial vs home-sales mail.
 */
const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, trim: true, default: '' },
    regions: [{ type: String, trim: true, index: true }],
    interests: [{ type: String, enum: ['industrial', 'home_sales', 'events', 'blog'] }],
    language: { type: String, enum: ['en', 'fr'], default: 'en' },
    isConfirmed: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    confirmToken: { type: String, select: false },
    unsubscribeToken: { type: String, select: false },
    source: { type: String, default: 'website' },
    confirmedAt: { type: Date },
    unsubscribedAt: { type: Date },
  },
  baseSchemaOptions
);

subscriberSchema.pre('save', function setTokens(next) {
  if (this.isNew) {
    this.confirmToken = crypto.randomBytes(24).toString('hex');
    this.unsubscribeToken = crypto.randomBytes(24).toString('hex');
  }
  next();
});

export default mongoose.model('Subscriber', subscriberSchema);
