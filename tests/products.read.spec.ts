import { z } from 'zod';

import { MISSING_PRODUCT_ID } from '../src/data/products';
import { expect, test } from '../src/fixtures/api.fixture';
import { errorSchema } from '../src/schemas/common.schema';
import {
  categorySchema,
  productIdListSchema,
  productListSchema,
  productSchema,
  productSummaryListSchema,
} from '../src/schemas/product.schema';
import { expectSchema } from '../src/utils/schema';

test.describe('Products API — чтение', () => {
  test('PRD-01 | возвращает первую страницу товаров по умолчанию @smoke', async ({
    productsApi,
  }) => {
    const response = await productsApi.list();

    expect(response.status()).toBe(200);

    const page = expectSchema(productListSchema, await response.json());

    expect(page.limit).toBe(30);
    expect(page.skip).toBe(0);
    expect(page.products).toHaveLength(30);
    expect(page.total).toBeGreaterThan(page.products.length);
  });

  test('PRD-02 | поддерживает limit и skip', async ({ productsApi }) => {
    const response = await productsApi.list({ limit: 5, skip: 0 });

    expect(response.status()).toBe(200);

    const page = expectSchema(productListSchema, await response.json());

    expect(page.limit).toBe(5);
    expect(page.skip).toBe(0);
    expect(page.products).toHaveLength(5);

    const ids = page.products.map((product) => product.id);
    expect(new Set(ids).size).toBe(ids.length); // дубликатов нет
  });

  test('PRD-03 | вторая страница не пересекается с первой', async ({ productsApi }) => {
    const [firstResponse, secondResponse] = await Promise.all([
      productsApi.list({ limit: 5, skip: 0 }),
      productsApi.list({ limit: 5, skip: 5 }),
    ]);

    const firstPage = expectSchema(productListSchema, await firstResponse.json(), 'page 1');
    const secondPage = expectSchema(productListSchema, await secondResponse.json(), 'page 2');

    expect(secondPage.skip).toBe(5);

    const firstIds = new Set(firstPage.products.map((product) => product.id));
    const overlap = secondPage.products.filter((product) => firstIds.has(product.id));

    expect(overlap, 'страницы не должны пересекаться').toEqual([]);
  });

  test('PRD-04 | limit=0 возвращает всю коллекцию (особенность API)', async ({ productsApi }) => {
    // select=id уменьшает тело ответа в ~100 раз: проверяем пагинацию, а не весь контент.
    const response = await productsApi.list({ limit: 0, select: 'id' });

    expect(response.status()).toBe(200);

    const page = expectSchema(productIdListSchema, await response.json());

    expect(page.products).toHaveLength(page.total);
    expect(page.products.length).toBeGreaterThan(0);
  });

  test('PRD-05 | limit больше размера коллекции не ломает API', async ({ productsApi }) => {
    const response = await productsApi.list({ limit: 1000, select: 'id' });

    expect(response.status()).toBe(200);

    const page = expectSchema(productIdListSchema, await response.json());

    expect(page.products).toHaveLength(page.total);
    expect(page.products.length).toBeLessThanOrEqual(1000);
  });

  test('PRD-06 | select возвращает только запрошенные поля (+ id)', async ({ productsApi }) => {
    const response = await productsApi.list({ limit: 3, select: 'title,price' });

    expect(response.status()).toBe(200);

    const page = expectSchema(productSummaryListSchema, await response.json());

    expect(page.products).toHaveLength(3);
    for (const product of page.products) {
      expect(Object.keys(product).sort()).toEqual(['id', 'price', 'title']);
    }
  });

  test('PRD-07 | сортирует по цене по возрастанию', async ({ productsApi }) => {
    const response = await productsApi.list({ limit: 10, sortBy: 'price', order: 'asc' });

    expect(response.status()).toBe(200);

    const page = expectSchema(productListSchema, await response.json());
    const prices = page.products.map((product) => product.price);

    expect(prices).toHaveLength(10);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('PRD-08 | поиск возвращает только подходящие товары', async ({ productsApi }) => {
    const response = await productsApi.search('phone', { limit: 5 });

    expect(response.status()).toBe(200);

    const page = expectSchema(productListSchema, await response.json());

    expect(page.total).toBeGreaterThan(0);
    expect(page.products.length).toBeGreaterThan(0);

    for (const product of page.products) {
      const haystack = `${product.title} ${product.description}`.toLowerCase();
      expect(haystack, `товар ${product.id} не содержит "phone" в названии/описании`).toContain(
        'phone',
      );
    }
  });

  test('PRD-09 | возвращает товар по id', async ({ productsApi }) => {
    const response = await productsApi.getById(1);

    expect(response.status()).toBe(200);

    const product = expectSchema(productSchema, await response.json());

    expect(product.id).toBe(1);
    expect(product.images.length).toBeGreaterThan(0);
  });

  test('PRD-10 | возвращает 404 для несуществующего товара', async ({ productsApi }) => {
    const response = await productsApi.getById(MISSING_PRODUCT_ID);

    expect(response.status()).toBe(404);

    const error = expectSchema(errorSchema, await response.json());

    expect(error.message).toBe(`Product with id '${MISSING_PRODUCT_ID}' not found`);
  });

  test('PRD-11 | возвращает список категорий', async ({ productsApi }) => {
    const response = await productsApi.categories();

    expect(response.status()).toBe(200);

    const categories = expectSchema(z.array(categorySchema), await response.json());
    const slugs = categories.map((category) => category.slug);

    expect(categories.length).toBeGreaterThan(0);
    expect(slugs).toContain('beauty');
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  test('PRD-12 | возвращает упрощённый список категорий', async ({ productsApi }) => {
    const response = await productsApi.categoryList();

    expect(response.status()).toBe(200);

    const slugs = expectSchema(z.array(z.string().min(1)), await response.json());

    expect(slugs).toContain('smartphones');
  });

  test('PRD-13 | фильтрует товары по категории', async ({ productsApi }) => {
    const response = await productsApi.byCategory('smartphones', { limit: 5 });

    expect(response.status()).toBe(200);

    const page = expectSchema(productListSchema, await response.json());

    expect(page.products.length).toBeGreaterThan(0);
    for (const product of page.products) {
      expect(product.category).toBe('smartphones');
    }
  });

  test('PRD-14 | на неизвестную категорию отвечает пустым списком', async ({ productsApi }) => {
    const response = await productsApi.byCategory('category-that-does-not-exist');

    expect(response.status()).toBe(200);

    const page = expectSchema(productListSchema, await response.json());

    expect(page.products).toEqual([]);
    expect(page.total).toBe(0);
  });
});
