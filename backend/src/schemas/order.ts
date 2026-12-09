import {z} from 'zod';
import {  OrderStatus,CUSTOM_CATEGORIES} from '../models/order.js';

const customerSchema = z.object({
    name:z.string().trim().min(2),
    phone:z.string().trim().regex(/^[6-9]\d{9}$/,'Enter a 10-digit Indian mobile number'),
    address:z.string().trim().min(5),
});

export const createOrderSchema = z.object({
    customer: customerSchema,

    items:z.array(z.object({
        productId:z.string().optional(),
        quantity:z.number().int().min(1).max(50),
        customNote:z.string().max(500).optional(),
    })).min(1),
    notes:z.string().max(1000).optional(),
});

export type CreateOrderInput= z.infer<typeof createOrderSchema>

const referencePhotoSchema = z
  .object({
    url: z.url(),
    publicId: z.string().startsWith('clayloom/custom-requests/'),
  })
  .refine(
    ({ url, publicId }) =>
      url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`) &&
      url.includes(`/${publicId}`),
    { message: "Photo must come from this shop's own uploads" },
  );

export const createCustomOrderSchema = z
  .object({
    customer: customerSchema,
    category: z.enum(CUSTOM_CATEGORIES),
    otherType: z.string().trim().min(2).max(60).optional(),
    description: z.string().trim().min(10).max(1000),
    budget: z.number().int().min(1).max(1_000_000),
    referencePhotos: z.array(referencePhotoSchema).max(3).default([]),
    notes: z.string().max(1000).optional(),
  })
  .refine((data) => data.category !== 'other' || data.otherType !== undefined, {
    message: 'Tell us what kind of item you want',
    path: ['otherType'],
  });

  
export type CreateCustomOrderInput = z.infer<typeof createCustomOrderSchema>;


export const updateStatusSchema = z.object({
  status: z.enum(OrderStatus), // Zod 3: z.nativeEnum(OrderStatus)
});

export const setPriceSchema = z.object({
  price: z.number().int().min(1).max(1_000_000),
});

export type SetPriceInput = z.infer<typeof setPriceSchema>;

export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;