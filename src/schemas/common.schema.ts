import { z } from 'zod';

/** Стандартное тело ошибки dummyjson: { "message": "..." } */
export const errorSchema = z.object({
  message: z.string().min(1),
});

export type ErrorResponse = z.infer<typeof errorSchema>;
