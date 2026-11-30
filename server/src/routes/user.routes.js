import express from 'express';
import * as userController from '../controllers/user.controller.js';
import { protect, restrictTo } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { ROLES } from '../config/constants.js';
import {
  createUserSchema,
  updateUserSchema,
  resetPasswordSchema,
} from '../validators/user.validator.js';

const router = express.Router();

router.use(protect, restrictTo(ROLES.SUPER_ADMIN, ROLES.ADMIN));

router.route('/').get(userController.getUsers).post(
  validate({ body: createUserSchema }),
  userController.createUser
);

router
  .route('/:id')
  .get(userController.getUser)
  .patch(validate({ body: updateUserSchema }), userController.updateUser)
  .delete(userController.deleteUser);

router.patch(
  '/:id/password',
  validate({ body: resetPasswordSchema }),
  userController.resetUserPassword
);

export default router;
