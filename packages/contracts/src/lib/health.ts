import { z } from 'zod';

/** Response of `GET /api/health`: liveness of the Vectora OS instance. */
export const HealthResponse = z.object({
  status: z.literal('ok'),
  version: z.string().min(1),
});

export type HealthResponse = z.infer<typeof HealthResponse>;
