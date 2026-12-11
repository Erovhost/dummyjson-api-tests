import type { APIRequestContext, APIResponse } from '@playwright/test';

export type QueryParams = Record<string, string | number | boolean | undefined>;

export type RequestOptions = {
  params?: QueryParams;
  headers?: Record<string, string>;
  data?: string | number | boolean | object;
};

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Тонкая обёртка над `APIRequestContext`.
 *
 * Зачем нужна:
 *  - единая точка, где можно добавить логирование или заголовки;
 *  - `failOnStatusCode: false`, чтобы негативные сценарии (400/401/404)
 *    проверялись в тестах, а не падали внутри клиента;
 *  - `params` не отправляет `undefined` в query string.
 */
export class HttpClient {
  constructor(private readonly request: APIRequestContext) {}

  get(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.send('GET', path, options);
  }

  post(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.send('POST', path, options);
  }

  put(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.send('PUT', path, options);
  }

  patch(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.send('PATCH', path, options);
  }

  delete(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.send('DELETE', path, options);
  }

  private send(method: HttpMethod, path: string, options: RequestOptions): Promise<APIResponse> {
    return this.request.fetch(path, {
      method,
      params: normalizeParams(options.params),
      headers: options.headers,
      data: options.data,
      failOnStatusCode: false,
    });
  }
}

function normalizeParams(
  params?: QueryParams,
): Record<string, string | number | boolean> | undefined {
  if (!params) {
    return undefined;
  }

  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined),
  ) as Record<string, string | number | boolean>;
}
