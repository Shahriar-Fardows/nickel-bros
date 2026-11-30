import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import Project from '../models/Project.js';
import { factory } from './factory.js';

const base = factory(Project, {
  searchFields: ['title.en', 'title.fr', 'client', 'sector', 'tags'],
  populate: [
    { path: 'services', select: 'title slug' },
    { path: 'equipment', select: 'title slug' },
    { path: 'createdBy', select: 'name' },
    'bannerTag',
  ],
});

/** GET /projects/flagship — the four hero case studies for the industrial page. */
export const getFlagship = asyncHandler(async (req, res) => {
  const projects = await Project.find({ isFlagship: true, status: 'published' })
    .sort('order -year')
    .limit(Number(req.query.limit) || 4);

  return sendResponse(res, { data: projects });
});

/** GET /projects/facets — sectors and years for the case-study filter bar. */
export const getFacets = asyncHandler(async (req, res) => {
  const [sectors, years] = await Promise.all([
    Project.distinct('sector', { status: 'published' }),
    Project.distinct('year', { status: 'published' }),
  ]);

  return sendResponse(res, {
    data: {
      sectors: sectors.filter(Boolean),
      years: years.filter(Boolean).sort((a, b) => b - a),
    },
  });
});

export const projectController = { ...base, getFlagship, getFacets };
