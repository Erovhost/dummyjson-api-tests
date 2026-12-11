/**
 * Единая точка чтения настроек окружения.
 * Значения можно переопределить переменными окружения, например:
 *   BASE_URL=https://dummyjson.com npx playwright test
 */
export const env = {
  baseUrl: process.env.BASE_URL ?? 'https://dummyjson.com',
  isCI: Boolean(process.env.CI),
} as const;
