import express from 'express';
import { protect, restrictTo, optionalAuth } from '../middlewares/auth.js';
import { ROLES } from '../config/constants.js';

export const WRITE_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EDITOR];
export const DELETE_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN];

/**
 * Standard resource router.
 *
 * Public : GET /            GET /:idOrSlug
 * Admin  : POST /   PATCH /reorder   PATCH /bulk-status   PATCH /:id   DELETE /:id
 *
 * `beforeParam` lets a resource register extra static GET routes
 * (e.g. /houses/map) before the /:id catch-all.
 */
export const crudRouter = (controller, { beforeParam } = {}) => {
  const router = express.Router();

  router.get('/', optionalAuth, controller.getAll);
  if (beforeParam) beforeParam(router);
  router.get('/:id', optionalAuth, controller.getOne);

  router.use(protect);
  router.post('/', restrictTo(...WRITE_ROLES), controller.createOne);
  router.patch('/reorder', restrictTo(...WRITE_ROLES), controller.reorder);
  router.patch('/bulk-status', restrictTo(...WRITE_ROLES), controller.bulkUpdateStatus);
  router.patch('/:id', restrictTo(...WRITE_ROLES), controller.updateOne);
  router.delete('/:id', restrictTo(...DELETE_ROLES), controller.deleteOne);

  return router;
};
