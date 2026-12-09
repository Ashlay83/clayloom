import type { AuthFetch } from "../context/AuthContext";
import { readApiError } from "./error";
import type { ProductImage } from "../types";

export const uploadProductImage = async (
    authFetch:AuthFetch,
    file:File,

):Promise<ProductImage>=>{
    const body = new FormData();
    body.append('image',file);

    const response = await authFetch('/api/upload',{ method:'POST',body});

    if(!response.ok)throw await readApiError(response);
    return response.json()as Promise<ProductImage>;
};

export type ReferencePhoto = {url:string,publicId:string};

export const uploadCustomPhoto = async(file:File):Promise<ReferencePhoto>=>{
    const body = new FormData();
    body.append('image',file);

    const response= await fetch('/api/upload/custom-photo',{method:'POST',body})

    if(!response.ok) throw await readApiError(response);
    return response.json()as Promise<ReferencePhoto>;
};


