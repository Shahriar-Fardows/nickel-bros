import mongoose from 'mongoose';
import { localized } from '../utils/localized.js';
import { baseSchemaOptions } from './shared.js';

/**
 * Move-cost calculator config. Deliberately simple for v1: a destination is
 * matched to a zone by postal prefix / province, and the estimate is
 * baseFee + perKm + size surcharge. Everything is editable from the admin
 * panel so the model can grow without a code change.
 */
const deliveryZoneSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // "BC Lower Mainland"
    code: { type: String, required: true, unique: true, lowercase: true, trim: true },
    label: localized(),

    // matching rules — first match wins, most specific first via `priority`
    postalPrefixes: [{ type: String, uppercase: true, trim: true }], // ["V6", "V7"]
    provinces: [{ type: String, uppercase: true, trim: true }], // ["BC", "WA"]
    country: { type: String, default: 'CA' },
    priority: { type: Number, default: 0, index: true },

    baseFee: { type: Number, required: true, min: 0 },
    perKmRate: { type: Number, default: 0, min: 0 },
    includedKm: { type: Number, default: 0 },
    minCharge: { type: Number, default: 0 },
    currency: { type: String, default: 'CAD' },

    // multipliers applied on top of the base — keyed by square footage band
    sizeTiers: [
      {
        _id: false,
        label: { type: String, default: '' },
        maxSquareFeet: { type: Number, required: true },
        multiplier: { type: Number, default: 1 },
        flatAddOn: { type: Number, default: 0 },
      },
    ],

    // storey / width surcharges
    surcharges: [
      {
        _id: false,
        key: { type: String, required: true }, // "two_storey", "over_width", "ferry"
        label: localized(),
        amount: { type: Number, default: 0 },
        isPercent: { type: Boolean, default: false },
      },
    ],

    // the estimate is shown as a ± range, never a hard quote
    rangePercent: { type: Number, default: 20 },

    exclusions: [
      {
        _id: false,
        text: localized(),
      },
    ],
    note: localized(),

    /**
     * Where this region's pin sits on the listings map. A house joins the pin
     * by naming this region (`House.region` holds the zone `name`), so
     * picking the region on a listing is all it takes. Unset = no pin.
     */
    mapPin: {
      type: new mongoose.Schema(
        {
          lat: { type: Number, required: true, min: -90, max: 90 },
          lng: { type: Number, required: true, min: -180, max: 180 },
        },
        { _id: false }
      ),
      default: undefined,
    },

    isActive: { type: Boolean, default: true, index: true },
  },
  baseSchemaOptions
);

export default mongoose.model('DeliveryZone', deliveryZoneSchema);
