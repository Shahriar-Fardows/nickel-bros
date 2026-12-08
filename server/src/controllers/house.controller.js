import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/response.js';
import House from '../models/House.js';
import DeliveryZone from '../models/DeliveryZone.js';
import { factory } from './factory.js';

const base = factory(House, {
  searchFields: ['title.en', 'title.fr', 'excerpt.en', 'region', 'tags'],
  populate: 'bannerTag',
});

/**
 * GET /houses/map — the listings map, one pin per region.
 *
 * Pins are Region Management's delivery zones that have a `mapPin`; a house
 * sits on a pin when its `region` is that zone's name. Each pin carries the
 * published, still-for-sale houses in it (only what a popup card needs) and
 * their count. Regions with no such house are left off — no empty pins.
 */
export const getMapPins = asyncHandler(async (req, res) => {
  const zones = await DeliveryZone.find({ 'mapPin.lat': { $ne: null } })
    .select('name code mapPin')
    .lean();
  const names = zones.map((zone) => zone.name);

  const houses = await House.find({
    status: 'published',
    houseStatus: { $in: ['available', 'reserved'] },
    region: { $in: names },
  })
    .select(
      'title slug price currency bedrooms bathrooms squareFeet houseStatus thumbnail region currentLocation createdAt updatedAt'
    )
    .sort('-createdAt')
    .lean();

  const pins = zones
    .map((zone) => {
      const list = houses.filter((house) => house.region === zone.name);
      return {
        _id: zone._id,
        name: zone.name,
        code: zone.code,
        lat: zone.mapPin.lat,
        lng: zone.mapPin.lng,
        count: list.length,
        houses: list,
      };
    })
    .filter((pin) => pin.count > 0);

  return sendResponse(res, { data: pins });
});

/** GET /houses/filters — distinct values so the front end can build its facets. */
export const getFilterOptions = asyncHandler(async (req, res) => {
  const [regions, buildingTypes, priceRange] = await Promise.all([
    House.distinct('region', { status: 'published' }),
    House.distinct('buildingType', { status: 'published' }),
    House.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: null, min: { $min: '$price' }, max: { $max: '$price' } } },
    ]),
  ]);

  return sendResponse(res, {
    data: {
      regions: regions.filter(Boolean),
      buildingTypes: buildingTypes.filter(Boolean),
      price: priceRange[0] ? { min: priceRange[0].min, max: priceRange[0].max } : { min: 0, max: 0 },
    },
  });
});

/** PATCH /houses/:id/view — fire-and-forget view counter. */
export const trackView = asyncHandler(async (req, res) => {
  const house = await House.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });
  if (!house) throw ApiError.notFound('House not found');

  return sendResponse(res, { message: 'View recorded' });
});

export const houseController = { ...base, getMapPins, getFilterOptions, trackView };
