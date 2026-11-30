import { z } from 'zod';

export const subscribeSchema = z.object({
  email: z.string().email('A valid email is required'),
  name: z.string().optional(),
  regions: z.array(z.string()).optional(),
  interests: z.array(z.enum(['industrial', 'home_sales', 'events', 'blog'])).optional(),
  language: z.enum(['en', 'fr']).optional(),
  source: z.string().optional(),
});
