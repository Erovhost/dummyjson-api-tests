import { expect } from '@playwright/test';
import type { ZodType } from 'zod';

/**
 * Проверяет, что тело ответа соответствует Zod-схеме, и возвращает
 * типизированные данные для дальнейших проверок.
 *
 * В отличие от `schema.parse()`, здесь формируется читаемое сообщение
 * со списком несовпавших полей — удобно смотреть в HTML-отчёте.
 */
export function expectSchema<T>(schema: ZodType<T>, value: unknown, label = 'response body'): T {
  const result = schema.safeParse(value);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  • ${issue.path.join('.') || '<root>'}: ${issue.message}`)
      .join('\n');

    expect(result.success, `Schema mismatch in ${label}:\n${details}`).toBe(true);

    // Сюда попадаем только если проверка выше не прервала тест.
    return value as T;
  }

  return result.data;
}
