import express from 'express';
import rateLimit from 'express-rate-limit';
import * as leadController from '../controllers/lead.controller.js';
import { protect, restrictTo } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createLeadSchema,
  updateLeadSchema,
  leadNoteSchema,
} from '../validators/lead.validator.js';
import { WRITE_ROLES, DELETE_ROLES } from './crudRouter.js';

const router = express.Router();

const formLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many submissions, please try again later' },
});

// public
router.post('/', formLimiter, validate({ body: createLeadSchema }), leadController.createLead);

// admin
router.use(protect, restrictTo(...WRITE_ROLES));
router.get('/', leadController.getLeads);
router.get('/:id', leadController.getLead);
router.patch('/:id', validate({ body: updateLeadSchema }), leadController.updateLead);
router.post('/:id/notes', validate({ body: leadNoteSchema }), leadController.addLeadNote);
router.delete('/:id', restrictTo(...DELETE_ROLES), leadController.deleteLead);

export default router;
