import express from 'express';
import rateLimit from 'express-rate-limit';
import * as subscriberController from '../controllers/subscriber.controller.js';
import { protect, restrictTo } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { subscribeSchema } from '../validators/subscriber.validator.js';
import { WRITE_ROLES, DELETE_ROLES } from './crudRouter.js';

const router = express.Router();

const signupLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 20 });

// public
router.post('/', signupLimiter, validate({ body: subscribeSchema }), subscriberController.subscribe);
router.get('/unsubscribe/:token', subscriberController.unsubscribe);

// admin
router.use(protect, restrictTo(...WRITE_ROLES));
router.get('/', subscriberController.getSubscribers);
router.get('/export', subscriberController.exportSubscribers);
router.delete('/:id', restrictTo(...DELETE_ROLES), subscriberController.deleteSubscriber);

export default router;
