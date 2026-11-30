import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/response.js';
import { ApiFeatures } from '../utils/apiFeatures.js';
import Lead from '../models/Lead.js';

/** POST /leads — public form submission (contact, quote, house inquiry). */
export const createLead = asyncHandler(async (req, res) => {
  const lead = await Lead.create({
    ...req.body,
    ipAddress: req.ip,
    pageUrl: req.body.pageUrl || req.get('referer') || '',
  });

  return sendResponse(res, {
    statusCode: 201,
    message: 'Thanks — our team will get back to you shortly.',
    data: { id: lead._id },
  });
});

export const getLeads = asyncHandler(async (req, res) => {
  const features = new ApiFeatures(Lead.find(), req.query, {
    searchFields: ['name', 'email', 'company', 'message'],
  })
    .filter()
    .search()
    .sort()
    .limitFields()
    .paginate();

  const [leads, total] = await Promise.all([
    features.query.populate('house', 'title slug price').populate('assignedTo', 'name email'),
    Lead.countDocuments(features.filterObject),
  ]);

  return sendResponse(res, { data: leads, meta: features.buildMeta(total) });
});

export const getLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id)
    .populate('house', 'title slug price')
    .populate('service', 'title slug')
    .populate('assignedTo', 'name email')
    .populate('notes.author', 'name');
  if (!lead) throw ApiError.notFound('Lead not found');

  return sendResponse(res, { data: lead });
});

export const updateLead = asyncHandler(async (req, res) => {
  const { status, assignedTo } = req.body;
  const lead = await Lead.findByIdAndUpdate(
    req.params.id,
    { status, assignedTo },
    { new: true, runValidators: true }
  );
  if (!lead) throw ApiError.notFound('Lead not found');

  return sendResponse(res, { message: 'Lead updated', data: lead });
});

export const addLeadNote = asyncHandler(async (req, res) => {
  const lead = await Lead.findByIdAndUpdate(
    req.params.id,
    { $push: { notes: { text: req.body.text, author: req.user._id } } },
    { new: true }
  );
  if (!lead) throw ApiError.notFound('Lead not found');

  return sendResponse(res, { message: 'Note added', data: lead });
});

export const deleteLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findByIdAndDelete(req.params.id);
  if (!lead) throw ApiError.notFound('Lead not found');

  return sendResponse(res, { message: 'Lead deleted', data: { id: req.params.id } });
});
