import mongoose from 'mongoose';
import { localized } from '../utils/localized.js';
import { baseSchemaOptions, fileSchema } from './shared.js';

/** Singleton document holding global site config (key: "global"). */
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true, index: true },

    siteName: { type: String, default: 'Nickel Bros' },
    tagline: localized(),
    logo: { type: fileSchema },
    logoLight: { type: fileSchema },
    favicon: { type: fileSchema },

    tollFreeNumber: { type: String, default: '1-866-BROS' },
    primaryEmail: { type: String, default: '' },
    salesEmail: { type: String, default: '' },

    social: {
      facebook: { type: String, default: '' },
      instagram: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      youtube: { type: String, default: '' },
      x: { type: String, default: '' },
    },

    // header / footer menus, editable from the admin panel
    navigation: { type: mongoose.Schema.Types.Mixed, default: {} },
    footer: { type: mongoose.Schema.Types.Mixed, default: {} },

    defaultSeo: {
      metaTitle: localized(),
      metaDescription: localized(),
      ogImage: { type: String, default: '' },
    },

    analytics: {
      gaId: { type: String, default: '' },
      gtmId: { type: String, default: '' },
    },

    languages: { type: [String], default: ['en', 'fr'] },
    maintenanceMode: { type: Boolean, default: false },
  },
  baseSchemaOptions
);

export default mongoose.model('Setting', settingSchema);
