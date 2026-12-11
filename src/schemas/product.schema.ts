import { z } from 'zod';

const isoDateString = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'must be a valid ISO date string');

export const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string(),
  date: isoDateString,
  reviewerName: z.string().min(1),
  reviewerEmail: z.string().email(),
});

/**
 * Полная схема товара — используется как контракт для GET /products/*.
 * Лишние поля не запрещаем: API может расширяться без поломки тестов.
 */
export const productSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.string().min(1),
  price: z.number().nonnegative(),
  discountPercentage: z.number().min(0).max(100),
  rating: z.number().min(0).max(5),
  stock: z.number().int().nonnegative(),
  tags: z.array(z.string()),
  brand: z.string().min(1).optional(),
  sku: z.string().min(1),
  weight: z.number().nonnegative(),
  dimensions: z.object({
    width: z.number(),
    height: z.number(),
    depth: z.number(),
  }),
  warrantyInformation: z.string(),
  shippingInformation: z.string(),
  availabilityStatus: z.string(),
  reviews: z.array(reviewSchema),
  returnPolicy: z.string(),
  minimumOrderQuantity: z.number().int().positive(),
  meta: z.object({
    createdAt: isoDateString,
    updatedAt: isoDateString,
    barcode: z.string().min(1),
    qrCode: z.string().url(),
  }),
  images: z.array(z.string().url()),
  thumbnail: z.string().url(),
});

/** Обёртка списка: одинаковый конверт для полного и сокращённого (`select`) ответа. */
function createProductListSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    products: z.array(itemSchema),
    total: z.number().int().nonnegative(),
    skip: z.number().int().nonnegative(),
    limit: z.number().int().nonnegative(),
  });
}

export const productListSchema = createProductListSchema(productSchema);

/** Ответ `?select=title,price` — id API добавляет всегда. */
export const productSummarySchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  price: z.number().nonnegative(),
});

export const productSummaryListSchema = createProductListSchema(productSummarySchema);

/** Минимальный ответ `?select=id` — используется для проверки пагинации на больших выборках. */
export const productIdListSchema = createProductListSchema(
  z.object({ id: z.number().int().positive() }),
);

export const categorySchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  url: z.string().url(),
});

export const deletedProductSchema = z.object({
  id: z.number().int().positive(),
  isDeleted: z.literal(true),
  deletedOn: isoDateString,
});

export type Product = z.infer<typeof productSchema>;
export type ProductList = z.infer<typeof productListSchema>;
export type ProductSummary = z.infer<typeof productSummarySchema>;
export type ProductSummaryList = z.infer<typeof productSummaryListSchema>;
export type Category = z.infer<typeof categorySchema>;
