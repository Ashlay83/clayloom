import {z} from 'zod';
import {checkoutSchema} from './checkout';


export const CUSTOM_CATEGORIES = ['hamper', 'keychain', 'crochet', 'other'] as const;
export type CustomCategory = (typeof CUSTOM_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<CustomCategory, string> = {
    hamper: 'Hamper',
    keychain: 'Keychain',
    crochet: 'Crochet piece',
    other: 'Something else',
};


export const customOrderSchema = checkoutSchema
    .pick({ name: true, phone: true, address: true, notes: true })
    .extend({
        category: z.enum(CUSTOM_CATEGORIES, { message: 'Choose what kind of order this is' }),
        otherType: z.string().trim().max(60, 'Keep it short (60 characters at most)'),
        description: z
            .string()
            .trim()
            .min(10, 'Tell us a bit more about what you want (at least 10 characters)')
            .max(1000, 'Description is too long (1000 characters at most)'),
        budget: z
            .string()
            .trim()
            .regex(/^\d+$/, 'Enter your budget as a whole number of rupees')
            .refine((value) => Number(value) >= 1 && Number(value) <= 1_000_000, 'Enter a budget between ₹1 and ₹10,00,000'),
    })
    .refine((data) => data.category !== 'other' || data.otherType.length >= 2, {
        message: 'Tell us what kind of item you want',
        path: ['otherType'],
    });

export type CustomOrderFields = z.infer<typeof customOrderSchema>;
export type CustomOrderErrors = Partial<Record<keyof CustomOrderFields, string>>;

type ValidationResult=
        |{ok:true;data:CustomOrderFields}
        |{ok:false;errors:CustomOrderErrors};

export function validateCustomOrder(values:unknown):ValidationResult{
    const result = customOrderSchema.safeParse(values);

    if(result.success){
        return {ok:true, data:result.data};

    }

    const errors:CustomOrderErrors={};
    for(const issue of result.error.issues){
        const field = issue.path[0];
            if(typeof field ==='string'&&!(field in errors)){
                errors[field as keyof CustomOrderFields]=issue.message;
            }
    }
    return{ok:false,errors};
}
