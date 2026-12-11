import { z } from 'zod';

import {
  EXISTING_PRODUCT_ID,
  MISSING_PRODUCT_ID,
  NEW_PRODUCT,
  PARTIAL_UPDATE,
  UPDATED_PRODUCT,
} from '../src/data/products';
import { expect, test } from '../src/fixtures/api.fixture';
import { errorSchema } from '../src/schemas/common.schema';
import { deletedProductSchema } from '../src/schemas/product.schema';
import { expectSchema } from '../src/utils/schema';

/**
 * CRUD-эндпоинты dummyjson — «песочница»: изменения возвращаются в ответе,
 * но не сохраняются на сервере. Поэтому проверяем тело ответа, а не повторный GET.
 */
test.describe('Products API — CRUD', () => {
  test('PRD-15 | создаёт товар и возвращает его с id', async ({ productsApi }) => {
    const response = await productsApi.add(NEW_PRODUCT);

    expect(response.status()).toBe(201);

    const body = expectSchema(
      z.object({ id: z.number().int().positive() }).passthrough(),
      await response.json(),
      'created product',
    );

    expect(body.title).toBe(NEW_PRODUCT.title);
    expect(body.price).toBe(NEW_PRODUCT.price);
    expect(body.category).toBe(NEW_PRODUCT.category);
  });

  test('PRD-16 | принимает payload без обязательных полей (нет валидации)', async ({
    productsApi,
  }) => {
    // Задокументированная особенность мок-API: POST /products/add не валидирует
    // обязательные поля и отвечает 201 с одним лишь id.
    const response = await productsApi.add({ price: 1 });

    expect(response.status()).toBe(201);

    const body = await response.json();

    expect(body.id).toEqual(expect.any(Number));
    expect(body).not.toHaveProperty('title');
  });

  test('PRD-17 | полностью обновляет товар через PUT', async ({ productsApi }) => {
    const response = await productsApi.replace(EXISTING_PRODUCT_ID, UPDATED_PRODUCT);

    expect(response.status()).toBe(200);

    const body = await response.json();

    expect(body.id).toBe(EXISTING_PRODUCT_ID);
    expect(body.title).toBe(UPDATED_PRODUCT.title);
    expect(body.price).toBe(UPDATED_PRODUCT.price);
  });

  test('PRD-18 | частично обновляет товар через PATCH', async ({ productsApi }) => {
    const beforeResponse = await productsApi.getById(EXISTING_PRODUCT_ID);
    expect(beforeResponse.status()).toBe(200);
    const before = await beforeResponse.json();

    const response = await productsApi.update(EXISTING_PRODUCT_ID, {
      ...PARTIAL_UPDATE,
      price: before.price + 1,
    });

    expect(response.status()).toBe(200);

    const body = await response.json();

    expect(body.price).toBe(before.price + 1);
    expect(body.title).toBe(before.title); // остальные поля не затёрты
  });

  test('PRD-19 | возвращает 404 при обновлении несуществующего товара', async ({ productsApi }) => {
    const response = await productsApi.replace(MISSING_PRODUCT_ID, UPDATED_PRODUCT);

    expect(response.status()).toBe(404);
    expect(expectSchema(errorSchema, await response.json()).message).toBe(
      `Product with id '${MISSING_PRODUCT_ID}' not found`,
    );
  });

  test('PRD-20 | удаляет товар и возвращает флаг isDeleted', async ({ productsApi }) => {
    const response = await productsApi.remove(EXISTING_PRODUCT_ID);

    expect(response.status()).toBe(200);

    const body = expectSchema(deletedProductSchema, await response.json());

    expect(body.id).toBe(EXISTING_PRODUCT_ID);
    expect(body.isDeleted).toBe(true);
  });

  test('PRD-21 | возвращает 404 при удалении несуществующего товара', async ({ productsApi }) => {
    const response = await productsApi.remove(MISSING_PRODUCT_ID);

    expect(response.status()).toBe(404);
    expect(expectSchema(errorSchema, await response.json()).message).toBe(
      `Product with id '${MISSING_PRODUCT_ID}' not found`,
    );
  });
});
