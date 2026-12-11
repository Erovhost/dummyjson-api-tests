import type { APIResponse } from '@playwright/test';

import type { HttpClient, QueryParams } from './http-client';

export type ProductListParams = {
  limit?: number;
  skip?: number;
  /** Список полей через запятую, например `title,price`. */
  select?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
};

export type ProductInput = {
  title?: string;
  description?: string;
  price?: number;
  category?: string;
  stock?: number;
  [key: string]: unknown;
};

/**
 * Эндпоинты товаров https://dummyjson.com/docs/products
 */
export class ProductsApi {
  constructor(private readonly http: HttpClient) {}

  /** GET /products */
  list(params: ProductListParams = {}): Promise<APIResponse> {
    return this.http.get('/products', { params: toQuery(params) });
  }

  /** GET /products/{id} */
  getById(id: number): Promise<APIResponse> {
    return this.http.get(`/products/${id}`);
  }

  /** GET /products/search?q=... */
  search(
    query: string,
    params: Omit<ProductListParams, 'sortBy' | 'order'> = {},
  ): Promise<APIResponse> {
    return this.http.get('/products/search', { params: { q: query, ...toQuery(params) } });
  }

  /** GET /products/categories */
  categories(): Promise<APIResponse> {
    return this.http.get('/products/categories');
  }

  /** GET /products/category-list */
  categoryList(): Promise<APIResponse> {
    return this.http.get('/products/category-list');
  }

  /** GET /products/category/{category} */
  byCategory(category: string, params: ProductListParams = {}): Promise<APIResponse> {
    return this.http.get(`/products/category/${encodeURIComponent(category)}`, {
      params: toQuery(params),
    });
  }

  /** POST /products/add */
  add(payload: ProductInput): Promise<APIResponse> {
    return this.http.post('/products/add', { data: payload });
  }

  /** PUT /products/{id} */
  replace(id: number, payload: ProductInput): Promise<APIResponse> {
    return this.http.put(`/products/${id}`, { data: payload });
  }

  /** PATCH /products/{id} */
  update(id: number, payload: ProductInput): Promise<APIResponse> {
    return this.http.patch(`/products/${id}`, { data: payload });
  }

  /** DELETE /products/{id} */
  remove(id: number): Promise<APIResponse> {
    return this.http.delete(`/products/${id}`);
  }
}

function toQuery(params: ProductListParams): QueryParams {
  return {
    limit: params.limit,
    skip: params.skip,
    select: params.select,
    sortBy: params.sortBy,
    order: params.order,
  };
}
