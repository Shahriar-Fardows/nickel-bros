import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/response.js';
import { ApiFeatures } from '../utils/apiFeatures.js';
import Subscriber from '../models/Subscriber.js';

/** POST /subscribers — newsletter signup, re-activates a previously unsubscribed email. */
export const subscribe = asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase();
  const existing = await Subscriber.findOne({ email });

  if (existing) {
    existing.isActive = true;
    existing.unsubscribedAt = undefined;
    if (req.body.regions) existing.regions = req.body.regions;
    if (req.body.interests) existing.interests = req.body.interests;
    if (req.body.name) existing.name = req.body.name;
    await existing.save();

    return sendResponse(res, { message: 'Subscription updated', data: { id: existing._id } });
  }

  const subscriber = await Subscriber.create({ ...req.body, email });
  return sendResponse(res, {
    statusCode: 201,
    message: 'Subscribed',
    data: { id: subscriber._id },
  });
});

/** GET /subscribers/unsubscribe/:token — one-click unsubscribe from an email footer. */
export const unsubscribe = asyncHandler(async (req, res) => {
  const subscriber = await Subscriber.findOne({ unsubscribeToken: req.params.token });
  if (!subscriber) throw ApiError.notFound('Invalid unsubscribe link');

  subscriber.isActive = false;
  subscriber.unsubscribedAt = new Date();
  await subscriber.save();

  return sendResponse(res, { message: 'You have been unsubscribed' });
});

export const getSubscribers = asyncHandler(async (req, res) => {
  const features = new ApiFeatures(Subscriber.find(), req.query, {
    searchFields: ['email', 'name'],
  })
    .filter()
    .search()
    .sort()
    .limitFields()
    .paginate();

  const [subscribers, total] = await Promise.all([
    features.query,
    Subscriber.countDocuments(features.filterObject),
  ]);

  return sendResponse(res, { data: subscribers, meta: features.buildMeta(total) });
});

/** GET /subscribers/export — CSV for the email platform. */
export const exportSubscribers = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.region) filter.regions = req.query.region;
  if (req.query.interest) filter.interests = req.query.interest;

  const subscribers = await Subscriber.find(filter).select('email name regions interests language');

  const rows = [
    'email,name,regions,interests,language',
    ...subscribers.map((s) =>
      [s.email, s.name, s.regions.join('|'), s.interests.join('|'), s.language]
        .map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ];

  res.header('Content-Type', 'text/csv');
  res.attachment('subscribers.csv');
  return res.send(rows.join('\n'));
});

export const deleteSubscriber = asyncHandler(async (req, res) => {
  const doc = await Subscriber.findByIdAndDelete(req.params.id);
  if (!doc) throw ApiError.notFound('Subscriber not found');

  return sendResponse(res, { message: 'Subscriber deleted', data: { id: req.params.id } });
});
