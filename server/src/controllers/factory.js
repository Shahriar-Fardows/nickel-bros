import mongoose from 'mongoose';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/response.js';
import { ApiFeatures } from '../utils/apiFeatures.js';

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

/**
 * Generic CRUD handlers shared by every content resource.
 *
 * options:
 *   searchFields   fields the ?search= term is matched against
 *   populate       string/array passed to Query#populate
 *   publicFilter   extra filter forced on unauthenticated requests
 */
export const factory = (Model, options = {}) => {
  const { searchFields = [], populate, publicFilter = { status: 'published' } } = options;

  const applyPopulate = (query) => (populate ? query.populate(populate) : query);

  const getAll = asyncHandler(async (req, res) => {
    // Admins (req.user set) see drafts; the public site only sees published.
    const baseFilter = req.user ? {} : { ...publicFilter };

    const features = new ApiFeatures(Model.find(baseFilter), req.query, { searchFields })
      .filter()
      .search()
      .sort()
      .limitFields()
      .paginate();

    const [docs, total] = await Promise.all([
      applyPopulate(features.query),
      Model.countDocuments({ ...baseFilter, ...features.filterObject }),
    ]);

    return sendResponse(res, { data: docs, meta: features.buildMeta(total) });
  });

  /** Accepts either a Mongo id or a slug. */
  const getOne = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const filter = isObjectId(id) ? { _id: id } : { slug: id };
    if (!req.user) Object.assign(filter, publicFilter);

    const doc = await applyPopulate(Model.findOne(filter));
    if (!doc) throw ApiError.notFound(`${Model.modelName} not found`);

    return sendResponse(res, { data: doc });
  });

  const createOne = asyncHandler(async (req, res) => {
    const payload = { ...req.body };
    if (Model.schema.path('createdBy')) payload.createdBy = req.user?._id;
    if (Model.schema.path('updatedBy')) payload.updatedBy = req.user?._id;

    const doc = await Model.create(payload);
    return sendResponse(res, {
      statusCode: 201,
      message: `${Model.modelName} created`,
      data: doc,
    });
  });

  const updateOne = asyncHandler(async (req, res) => {
    const payload = { ...req.body };
    if (Model.schema.path('updatedBy')) payload.updatedBy = req.user?._id;

    const doc = await Model.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });
    if (!doc) throw ApiError.notFound(`${Model.modelName} not found`);

    return sendResponse(res, { message: `${Model.modelName} updated`, data: doc });
  });

  const deleteOne = asyncHandler(async (req, res) => {
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) throw ApiError.notFound(`${Model.modelName} not found`);

    return sendResponse(res, { message: `${Model.modelName} deleted`, data: { id: doc._id } });
  });

  /** PATCH /bulk-status  { ids: [], status: "published" } */
  const bulkUpdateStatus = asyncHandler(async (req, res) => {
    const { ids = [], status } = req.body;
    const result = await Model.updateMany(
      { _id: { $in: ids } },
      { status, updatedBy: req.user?._id }
    );
    return sendResponse(res, {
      message: `${result.modifiedCount} item(s) updated`,
      data: { modified: result.modifiedCount },
    });
  });

  /** PATCH /reorder  { items: [{ id, order }] } */
  const reorder = asyncHandler(async (req, res) => {
    const { items = [] } = req.body;
    await Model.bulkWrite(
      items.map(({ id, order }) => ({
        updateOne: { filter: { _id: id }, update: { order } },
      }))
    );
    return sendResponse(res, { message: 'Order updated', data: { count: items.length } });
  });

  return { getAll, getOne, createOne, updateOne, deleteOne, bulkUpdateStatus, reorder };
};
