import { z } from 'zod';
import { LEAD_TYPES, LEAD_STATUS, DIVISIONS } from '../config/constants.js';

export const createLeadSchema = z.object({
  type: z.enum(LEAD_TYPES).optional(),
  division: z.enum(DIVISIONS).optional(),
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('A valid email is required'),
  phone: z.string().optional(),
  company: z.string().optional(),
  message: z.string().max(5000).optional(),
  house: z.string().optional(),
  service: z.string().optional(),
  deliveryPostalCode: z.string().optional(),
  estimateSnapshot: z.any().optional(),
  pageUrl: z.string().optional(),
  utm: z.record(z.string()).optional(),
});

export const updateLeadSchema = z.object({
  status: z.enum(LEAD_STATUS).optional(),
  assignedTo: z.string().nullable().optional(),
});

export const leadNoteSchema = z.object({
  text: z.string().min(1, 'Note cannot be empty'),
});
