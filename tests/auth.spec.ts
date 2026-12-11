import { USERS } from '../src/data/users';
import { expect, test } from '../src/fixtures/api.fixture';
import {
  loginResponseSchema,
  meResponseSchema,
  refreshResponseSchema,
} from '../src/schemas/auth.schema';
import { errorSchema } from '../src/schemas/common.schema';
import { expectSchema } from '../src/utils/schema';

test.describe('Auth API', () => {
  test.describe('POST /auth/login', () => {
    test('AUTH-01 | возвращает токены для валидных учётных данных @smoke', async ({ authApi }) => {
      const response = await authApi.login(USERS.valid);

      expect(response.status()).toBe(200);

      const body = expectSchema(loginResponseSchema, await response.json());

      expect(body.username).toBe(USERS.valid.username);
      expect(body.accessToken).not.toBe(body.refreshToken);
      expect(body.accessToken.split('.')).toHaveLength(3); // JWT: header.payload.signature
    });

    test('AUTH-02 | отклоняет неверный пароль', async ({ authApi }) => {
      const response = await authApi.login(USERS.wrongPassword);

      expect(response.status()).toBe(400);

      const body = expectSchema(errorSchema, await response.json());

      expect(body.message).toBe('Invalid credentials');
      expect(body).not.toHaveProperty('accessToken');
    });

    test('AUTH-03 | отклоняет несуществующего пользователя', async ({ authApi }) => {
      const response = await authApi.login(USERS.unknown);

      expect(response.status()).toBe(400);
      expect(expectSchema(errorSchema, await response.json()).message).toBe('Invalid credentials');
    });

    test('AUTH-04 | возвращает 400 на пустое тело запроса', async ({ authApi }) => {
      const response = await authApi.login({});

      expect(response.status()).toBe(400);
      expect(expectSchema(errorSchema, await response.json()).message).toBe(
        'Username and password required',
      );
    });

    test('AUTH-05 | возвращает 400, если не передан пароль', async ({ authApi }) => {
      const response = await authApi.login({ username: USERS.valid.username });

      expect(response.status()).toBe(400);
      expect(expectSchema(errorSchema, await response.json()).message).toBe(
        'Username and password required',
      );
    });
  });

  test.describe('GET /auth/me', () => {
    test('AUTH-06 | возвращает профиль по валидному токену @smoke', async ({
      authApi,
      session,
    }) => {
      const response = await authApi.me(session.accessToken);

      expect(response.status()).toBe(200);

      const body = expectSchema(meResponseSchema, await response.json());

      expect(body.id).toBe(session.userId);
      expect(body.username).toBe(session.username);
    });

    test('AUTH-07 | возвращает 401 без токена', async ({ authApi }) => {
      const response = await authApi.me();

      expect(response.status()).toBe(401);
      expect(expectSchema(errorSchema, await response.json()).message).toBe(
        'Access Token is required',
      );
    });

    test('AUTH-08 | возвращает 401 на невалидный токен', async ({ authApi }) => {
      const response = await authApi.me('garbage-token');

      expect(response.status()).toBe(401);
      expect(expectSchema(errorSchema, await response.json()).message).toBe(
        'Invalid/Expired Token!',
      );
    });

    test('AUTH-09 | на структурно битый JWT отвечает 500 вместо 401 (дефект)', async ({
      authApi,
    }) => {
      // Найденный дефект: строка из трёх сегментов воспринимается как JWT,
      // и вместо 401 API падает с 500. Тест фиксирует фактическое поведение,
      // чтобы регресс был заметен после исправления на стороне сервиса.
      const response = await authApi.me('a.b.c');

      expect(response.status()).toBe(500);
      expect(expectSchema(errorSchema, await response.json()).message).toBe('invalid token');
    });
  });

  test.describe('POST /auth/refresh', () => {
    test('AUTH-10 | выдаёт новый access token по refresh token', async ({ authApi, session }) => {
      const response = await authApi.refresh(session.refreshToken);

      expect(response.status()).toBe(200);

      const tokens = expectSchema(refreshResponseSchema, await response.json());

      // Главное — токен валиден и работает; значение может совпасть,
      // если старый и новый токены выпущены в одну секунду.
      const meResponse = await authApi.me(tokens.accessToken);
      expect(meResponse.status()).toBe(200);
    });

    test('AUTH-11 | отклоняет невалидный refresh token', async ({ authApi }) => {
      const response = await authApi.refresh('invalid-refresh-token');

      expect(response.status()).toBe(403);
      expect(expectSchema(errorSchema, await response.json()).message).toBe(
        'Invalid refresh token',
      );
    });
  });
});
