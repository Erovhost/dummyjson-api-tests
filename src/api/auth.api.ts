import type { APIResponse } from '@playwright/test';

import type { HttpClient } from './http-client';

export type Credentials = {
  username: string;
  password: string;
  expiresInMins?: number;
};

/**
 * Эндпоинты авторизации https://dummyjson.com/docs/auth
 */
export class AuthApi {
  constructor(private readonly http: HttpClient) {}

  /** POST /auth/login */
  login(credentials: Partial<Credentials>): Promise<APIResponse> {
    return this.http.post('/auth/login', { data: credentials });
  }

  /**
   * GET /auth/me
   * Без токена метод вызывается намеренно — так проверяется сценарий 401.
   */
  me(accessToken?: string): Promise<APIResponse> {
    const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined;

    return this.http.get('/auth/me', { headers });
  }

  /** POST /auth/refresh */
  refresh(refreshToken: string): Promise<APIResponse> {
    return this.http.post('/auth/refresh', { data: { refreshToken } });
  }
}
