import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/response.js';
import { ApiFeatures } from '../utils/apiFeatures.js';
import User from '../models/User.js';
import { ROLES } from '../config/constants.js';

export const getUsers = asyncHandler(async (req, res) => {
  const features = new ApiFeatures(User.find(), req.query, {
    searchFields: ['name', 'email'],
  })
    .filter()
    .search()
    .sort()
    .limitFields()
    .paginate();

  const [users, total] = await Promise.all([
    features.query,
    User.countDocuments(features.filterObject),
  ]);

  return sendResponse(res, { data: users, meta: features.buildMeta(total) });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  return sendResponse(res, { data: user });
});

export const createUser = asyncHandler(async (req, res) => {
  const exists = await User.findOne({ email: req.body.email.toLowerCase() });
  if (exists) throw ApiError.conflict('A user with this email already exists');

  const user = await User.create(req.body);
  return sendResponse(res, { statusCode: 201, message: 'User created', data: user });
});

export const updateUser = asyncHandler(async (req, res) => {
  // Password changes go through the dedicated endpoint so hashing runs.
  const { password, ...payload } = req.body;

  const user = await User.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  });
  if (!user) throw ApiError.notFound('User not found');

  return sendResponse(res, { message: 'User updated', data: user });
});

export const resetUserPassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) throw ApiError.notFound('User not found');

  user.password = req.body.newPassword;
  await user.save();

  return sendResponse(res, { message: 'Password reset' });
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    throw ApiError.badRequest('You cannot delete your own account');
  }

  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden('Super admin cannot be deleted');
  }

  await user.deleteOne();
  return sendResponse(res, { message: 'User deleted', data: { id: req.params.id } });
});
