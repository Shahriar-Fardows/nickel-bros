import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/response.js';
import House from '../models/House.js';
import { factory } from './factory.js';

const base = factory(House, {
  searchFields: ['title.en', 'title.fr', 'excerpt.en', 'region', 'tags'],
  populate: 'bannerTag',
});

/** GET /houses/map — light payload for the listings map. */
export const getMapPins = asyncHandler(async (req, res) => {
  const filter = { status: 'published', houseStatus: { $in: ['available', 'reserved'] } };
  if (req.query.region) filter.region = req.query.region;

  const houses = await House.find(filter).select(
    'title slug price currency bedrooms bathrooms squareFeet houseStatus thumbnail region currentLocation.lat currentLocation.lng currentLocation.city'
  );

  return sendResponse(res, {
    data: houses.filter((house) => house.currentLocation?.lat != null),
  });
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
