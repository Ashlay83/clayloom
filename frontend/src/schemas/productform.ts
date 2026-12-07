import {z} from 'zod';
import { PRODUCT_CATEGORIES } from '../services/adminProducts';

export const productFormSchema = z.object({
    name:z.string().trim().min(2,'Name must be least 2 Characters').max(100,'Name is too Long (100 characters max)'),
    price:z.string().trim().regex(/^\d+$/,'Enter the price in whole ruppes,like 150').transform(Number),
    description:z.string().trim().max(1000,'Description is too long (1000 Character Maximum)'),
    category:z.enum(PRODUCT_CATEGORIES),
    inStock:z.boolean(),

})

export type ProductFormState = z.input<typeof productFormSchema>

