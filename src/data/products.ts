import type { ProductInput } from '../api/products.api';

export const NEW_PRODUCT: ProductInput = {
  title: 'QA Automation Handbook',
  description: 'A practical guide to API test automation with Playwright.',
  price: 49.99,
  category: 'books',
  stock: 25,
};

export const UPDATED_PRODUCT: ProductInput = {
  title: 'QA Automation Handbook (2nd edition)',
  price: 59.99,
};

export const PARTIAL_UPDATE: ProductInput = {
  price: 34.5,
};

/** ID, которого гарантированно нет в коллекции dummyjson. */
export const MISSING_PRODUCT_ID = 999_999;

/** Товар, который существует и не меняется между запусками. */
export const EXISTING_PRODUCT_ID = 1;
