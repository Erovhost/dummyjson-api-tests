import { z } from 'zod';

/**
 * Общие поля пользователя, которые возвращают /auth/login и /auth/me.
 */
const userSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().min(1),
  email: z.string().email(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  gender: z.string().min(1),
  image: z.string().url(),
});

export const loginResponseSchema = userSchema.extend({
  accessToken: z.string().min(20),
  refreshToken: z.string().min(20),
});

export const meResponseSchema = userSchema;

export const refreshResponseSchema = z.object({
  accessToken: z.string().min(20),
  refreshToken: z.string().min(20),
});

export type LoginResponse = z.infer<typeof loginResponseSchema>;
export type MeResponse = z.infer<typeof meResponseSchema>;
export type RefreshResponse = z.infer<typeof refreshResponseSchema>;
