import { test as base, expect } from '@playwright/test';

import { AuthApi } from '../api/auth.api';
import { HttpClient } from '../api/http-client';
import { ProductsApi } from '../api/products.api';
import { env } from '../config/env';
import { USERS } from '../data/users';
import { loginResponseSchema } from '../schemas/auth.schema';
import { expectSchema } from '../utils/schema';

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  userId: number;
  username: string;
};

type ApiFixtures = {
  http: HttpClient;
  authApi: AuthApi;
  productsApi: ProductsApi;
  /** Авторизованная сессия, общая для всех тестов воркера. */
  session: AuthSession;
  accessToken: string;
};

type WorkerFixtures = {
  /** Один логин на воркер: экономит запросы и не упирается в rate limit. */
  workerSession: AuthSession;
};

export const test = base.extend<ApiFixtures, WorkerFixtures>({
  http: async ({ request }, use) => {
    await use(new HttpClient(request));
  },

  authApi: async ({ http }, use) => {
    await use(new AuthApi(http));
  },

  productsApi: async ({ http }, use) => {
    await use(new ProductsApi(http));
  },

  workerSession: [
    async ({ playwright }, use) => {
      const context = await playwright.request.newContext({ baseURL: env.baseUrl });

      const response = await context.post('/auth/login', {
        data: USERS.valid,
        failOnStatusCode: false,
      });

      expect(response.status(), 'worker setup: login must succeed').toBe(200);
      const login = expectSchema(
        loginResponseSchema,
        await response.json(),
        'login (worker setup)',
      );

      await use({
        accessToken: login.accessToken,
        refreshToken: login.refreshToken,
        userId: login.id,
        username: login.username,
      });

      await context.dispose();
    },
    { scope: 'worker' },
  ],

  session: async ({ workerSession }, use) => {
    await use(workerSession);
  },

  accessToken: async ({ session }, use) => {
    await use(session.accessToken);
  },
});

export { expect };
