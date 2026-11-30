import express from 'express';
import * as calculatorController from '../controllers/calculator.controller.js';
import { deliveryZoneController } from '../controllers/resources.js';
import { protect, restrictTo, optionalAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { estimateSchema } from '../validators/calculator.validator.js';
import { WRITE_ROLES, DELETE_ROLES } from './crudRouter.js';

const router = express.Router();

// public
router.get('/zones', calculatorController.getZones);
router.post('/estimate', validate({ body: estimateSchema }), calculatorController.estimate);

// admin — full CRUD on the rate table
router.get('/admin/zones', optionalAuth, deliveryZoneController.getAll);
router.get('/admin/zones/:id', optionalAuth, deliveryZoneController.getOne);

router.use(protect);
router.post('/admin/zones', restrictTo(...WRITE_ROLES), deliveryZoneController.createOne);
router.patch('/admin/zones/:id', restrictTo(...WRITE_ROLES), deliveryZoneController.updateOne);
router.delete('/admin/zones/:id', restrictTo(...DELETE_ROLES), deliveryZoneController.deleteOne);

export default router;
