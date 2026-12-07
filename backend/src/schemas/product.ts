import {z}from 'zod';

export const PRODUCT_CATEGORIES =['crochet','keychain','other'] as const;

export const createProductSchema = z.object({
    name:z.string().trim().min(2).max(100),
    price:z.number().int().min(0),
    description:z.string().trim().max(1000).optional(),
    category:z.enum(PRODUCT_CATEGORIES).optional(),
    inStock:z.boolean().optional(),
});

export const updateProductSchema = createProductSchema
    .partial()
    .refine((data)=>Object.keys(data).length>0,{
        message:'Send at least one field ot update'
    });