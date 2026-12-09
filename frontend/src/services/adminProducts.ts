import type {AuthFetch} from '../context/AuthContext'
import { readApiError } from './error'
import type { Product ,ProductImage} from '../types'

export const PRODUCT_CATEGORIES = ['crochet','keychain','other']as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export type ProductInput ={
    name:string;
    price:number;
    description?:string |undefined;
    category?:ProductCategory | undefined;
    inStock?:boolean |undefined;
    image?:ProductImage|undefined;
}

export type ProductChanges = Partial<Omit<ProductInput, 'image'>> & {
  image?: ProductImage | null | undefined;
};

export const createProduct = async(
    authFetch: AuthFetch,
    input:ProductInput,
):Promise<Product> => {
    const response= await authFetch('/api/products',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(input),
    
    });
    
    if(!response.ok)throw await readApiError(response);
    
    return response.json()as Promise<Product>;
};

export const updateProduct = async(
    authFetch:AuthFetch,
    id:string,
    changes:ProductChanges,
):Promise<Product> =>{
    const response= await authFetch(`/api/products/${encodeURIComponent(id)}`,{
        method:'PATCH',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(changes),
    });
    if(!response.ok) throw await readApiError(response);
    return response.json()as Promise<Product>;

};

export const deleteProduct = async(
    authFetch:AuthFetch,
    id:string
):Promise<void>=>{
    const response= await authFetch(`/api/products/${encodeURIComponent(id)}`,{
        method:'DELETE',
    });

    if(!response.ok) throw await readApiError(response);
}