import {z}from 'zod';


export const PRODUCT_CATEGORIES =['crochet','keychain','other'] as const;

const imageSchema =z.object({
    url:z.url(),
    publicId:z.string().min(1),
})
.refine(
    ({url,publicId})=>
        url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`)&&
        publicId.startsWith('clayloom/'),
        {message:'Image must come from this shop\'s own uploads'},
)

export const createProductSchema = z.object({
    name:z.string().trim().min(2).max(100),
    price:z.number().int().min(0),
    description:z.string().trim().max(1000).optional(),
    category:z.enum(PRODUCT_CATEGORIES).optional(),
    inStock:z.boolean().optional(),
    image: imageSchema.optional(),
});

export const updateProductSchema = createProductSchema
    .partial()
    .extend({ image: imageSchema.nullable().optional() })
    .refine((data)=>Object.keys(data).length>0,{
        message:'Send at least one field to update'
    });