import { z } from 'zod';

export const estimateSchema = z.object({
  houseId: z.string().optional(),
  squareFeet: z.coerce.number().min(0).optional(),
  stories: z.coerce.number().min(1).max(5).optional(),
  zoneCode: z.string().optional(),
  destination: z
    .object({
      postalCode: z.string().optional(),
      province: z.string().optional(),
      city: z.string().optional(),
      lat: z.coerce.number().optional(),
      lng: z.coerce.number().optional(),
    })
    .optional(),
  surcharges: z.array(z.string()).optional(),
});
