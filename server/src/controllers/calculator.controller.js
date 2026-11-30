import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/response.js';
import DeliveryZone from '../models/DeliveryZone.js';
import House from '../models/House.js';

const EARTH_RADIUS_KM = 6371;

const haversineKm = (a, b) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h)));
};

/** Longest matching postal prefix wins, then province, then priority. */
const resolveZone = async ({ postalCode = '', province = '', zoneCode }) => {
  if (zoneCode) return DeliveryZone.findOne({ code: zoneCode.toLowerCase(), isActive: true });

  const normalized = postalCode.toUpperCase().replace(/\s/g, '');
  const zones = await DeliveryZone.find({ isActive: true }).sort('-priority');

  if (normalized) {
    const byPostal = zones
      .map((zone) => ({
        zone,
        match: zone.postalPrefixes
          .filter((prefix) => normalized.startsWith(prefix))
          .sort((a, b) => b.length - a.length)[0],
      }))
      .filter((entry) => entry.match)
      .sort((a, b) => b.match.length - a.match.length)[0];

    if (byPostal) return byPostal.zone;
  }

  if (province) {
    const byProvince = zones.find((zone) => zone.provinces.includes(province.toUpperCase()));
    if (byProvince) return byProvince;
  }

  return null;
};

/** GET /calculator/zones — powers the destination dropdown on the listing page. */
export const getZones = asyncHandler(async (req, res) => {
  const zones = await DeliveryZone.find({ isActive: true })
    .select('name code label baseFee currency rangePercent exclusions note')
    .sort('priority name');

  return sendResponse(res, { data: zones });
});

/**
 * POST /calculator/estimate
 * body: { houseId?, squareFeet?, stories?, destination: { postalCode, province, lat, lng },
 *         zoneCode?, surcharges: ["ferry"] }
 *
 * v1 is intentionally a ballpark range, not a quote — every response carries
 * the exclusions list and a "contact sales" flag.
 */
export const estimate = asyncHandler(async (req, res) => {
  const { houseId, destination = {}, zoneCode, surcharges = [] } = req.body;

  let house = null;
  let squareFeet = Number(req.body.squareFeet) || 0;
  let stories = Number(req.body.stories) || 1;

  if (houseId) {
    house = await House.findById(houseId).select(
      'title slug price currency squareFeet stories currentLocation region'
    );
    if (!house) throw ApiError.notFound('House not found');
    squareFeet = squareFeet || house.squareFeet;
    stories = stories || house.stories;
  }

  const zone = await resolveZone({ ...destination, zoneCode });
  if (!zone) {
    return sendResponse(res, {
      message: 'We do not have a published rate for this destination yet.',
      data: {
        zone: null,
        contactSales: true,
        housePrice: house?.price ?? null,
        delivery: null,
      },
    });
  }

  // distance leg (only when we have both ends on the map)
  const origin = house?.currentLocation;
  let distanceKm = null;
  if (origin?.lat != null && origin?.lng != null && destination.lat != null && destination.lng != null) {
    distanceKm = haversineKm(origin, destination);
  }

  const billableKm = distanceKm ? Math.max(distanceKm - zone.includedKm, 0) : 0;

  const tier = [...zone.sizeTiers]
    .sort((a, b) => a.maxSquareFeet - b.maxSquareFeet)
    .find((entry) => squareFeet <= entry.maxSquareFeet);

  const breakdown = [
    { key: 'base', label: 'Base move fee', amount: zone.baseFee },
    { key: 'distance', label: 'Distance', amount: Math.round(billableKm * zone.perKmRate) },
    { key: 'size', label: 'Size adjustment', amount: tier?.flatAddOn || 0 },
  ];

  let subtotal = breakdown.reduce((sum, line) => sum + line.amount, 0);
  subtotal *= tier?.multiplier || 1;
  if (stories > 1) subtotal *= 1 + 0.05 * (stories - 1);

  zone.surcharges
    .filter((item) => surcharges.includes(item.key))
    .forEach((item) => {
      const amount = item.isPercent ? (subtotal * item.amount) / 100 : item.amount;
      breakdown.push({ key: item.key, label: item.label?.en || item.key, amount: Math.round(amount) });
      subtotal += amount;
    });

  const total = Math.max(Math.round(subtotal), zone.minCharge);
  const spread = zone.rangePercent / 100;

  return sendResponse(res, {
    message: 'Estimate generated',
    data: {
      zone: { code: zone.code, name: zone.name, label: zone.label },
      house: house && {
        id: house._id,
        title: house.title,
        slug: house.slug,
        price: house.price,
      },
      inputs: { squareFeet, stories, distanceKm, surcharges },
      breakdown,
      delivery: {
        low: Math.round(total * (1 - spread)),
        estimate: total,
        high: Math.round(total * (1 + spread)),
        currency: zone.currency,
      },
      totalWithHouse: house
        ? {
            low: Math.round(house.price + total * (1 - spread)),
            high: Math.round(house.price + total * (1 + spread)),
            currency: zone.currency,
          }
        : null,
      exclusions: zone.exclusions,
      note: zone.note,
      contactSales: true,
      disclaimer:
        'This is a preliminary estimate for a standard delivery. Permits, utility work, site preparation and foundation are not included. Contact our sales team for an accurate quote.',
    },
  });
});
