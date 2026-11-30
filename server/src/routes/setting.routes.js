import express from 'express';
import * as settingController from '../controllers/setting.controller.js';
import { protect, restrictTo } from '../middlewares/auth.js';
import { ROLES } from '../config/constants.js';

const router = express.Router();

router.get('/', settingController.getSettings);
router.patch(
  '/',
  protect,
  restrictTo(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  settingController.updateSettings
);

export default router;
