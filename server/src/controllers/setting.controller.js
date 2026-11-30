import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import Setting from '../models/Setting.js';

/** GET /settings — public; creates the singleton on first call. */
export const getSettings = asyncHandler(async (req, res) => {
  let settings = await Setting.findOne({ key: 'global' });
  if (!settings) settings = await Setting.create({ key: 'global' });

  return sendResponse(res, { data: settings });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await Setting.findOneAndUpdate(
    { key: 'global' },
    { ...req.body, key: 'global' },
    { new: true, upsert: true, runValidators: true }
  );

  return sendResponse(res, { message: 'Settings updated', data: settings });
});
