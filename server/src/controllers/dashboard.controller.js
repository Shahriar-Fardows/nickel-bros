import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import House from '../models/House.js';
import Project from '../models/Project.js';
import Post from '../models/Post.js';
import Lead from '../models/Lead.js';
import Subscriber from '../models/Subscriber.js';
import Event from '../models/Event.js';

/** GET /dashboard/stats — the admin panel landing screen. */
export const getStats = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    houses,
    housesAvailable,
    projects,
    posts,
    leads,
    newLeads,
    subscribers,
    upcomingEvents,
    leadsByType,
    recentLeads,
  ] = await Promise.all([
    House.countDocuments(),
    House.countDocuments({ houseStatus: 'available', status: 'published' }),
    Project.countDocuments(),
    Post.countDocuments(),
    Lead.countDocuments(),
    Lead.countDocuments({ status: 'new' }),
    Subscriber.countDocuments({ isActive: true }),
    Event.countDocuments({ startsAt: { $gte: new Date() }, status: 'published' }),
    Lead.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
    Lead.find().sort('-createdAt').limit(8).select('name email type status createdAt'),
  ]);

  return sendResponse(res, {
    data: {
      counts: {
        houses,
        housesAvailable,
        projects,
        posts,
        leads,
        newLeads,
        subscribers,
        upcomingEvents,
      },
      leadsByType: leadsByType.map((row) => ({ type: row._id, count: row.count })),
      recentLeads,
    },
  });
});
