import express from 'express';
import * as mediaController from '../controllers/media.controller.js';
import { protect, restrictTo } from '../middlewares/auth.js';
import { upload } from '../middlewares/upload.js';
import { WRITE_ROLES, DELETE_ROLES } from './crudRouter.js';

const router = express.Router();

router.use(protect);

router.get('/', mediaController.getMediaList);
router.get('/folders', mediaController.getFolders);
router.post(
  '/',
  restrictTo(...WRITE_ROLES),
  upload.array('files', 20),
  mediaController.uploadMedia
);
router.patch('/:id', restrictTo(...WRITE_ROLES), mediaController.updateMedia);
router.delete('/:id', restrictTo(...DELETE_ROLES), mediaController.deleteMedia);

export default router;
