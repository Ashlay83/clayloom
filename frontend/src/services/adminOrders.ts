import type {OrderStatus} from './orders';
import {  type AuthFetch } from '../context/AuthContext';
import { readApiError } from './error';
import type { ReferencePhoto } from './upload';
import type { CustomCategory } from '../schemas/customOrder';

export type AdminOrderItem = {
    productId?: string; // missing = custom request
    name: string;
    unitPrice?: number; // missing = price pending
    quantity: number;
    customNote?: string;
    customCategory?: CustomCategory;
    otherType?: string;
    budget?: number;
    referencePhotos?: ReferencePhoto[];
};

export type AdminOrder ={
    id:string;
    code:string;
    customer:{name:string;phone:string;address:string};
    items:AdminOrderItem[];
    notes?:string;
    status:OrderStatus;
    paid:boolean;
    createdAt:string;
    updatedAt:string;
};



export const getAdminOrders = async(authFetch :AuthFetch, status?:OrderStatus,) : Promise<AdminOrder[]> =>{
    const query = status ? `?status=${encodeURIComponent(status)}`:'';
    const response= await authFetch(`/api/orders${query}`);

    if(!response.ok) throw await readApiError(response);
    return response.json() as Promise<AdminOrder[]>;
};

export const updateOrderStatus = async (authfetch:AuthFetch,id:string,status:OrderStatus): Promise<AdminOrder>=>{
    const response = await authfetch(`/api/orders/${encodeURIComponent(id)}/status`,{
        method:'PATCH',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({status}),
    });

    if(!response.ok) throw await readApiError(response);
    return response.json()as Promise<AdminOrder>;
}

export const setOrderPrice = async (authFetch: AuthFetch, id: string, price: number): Promise<AdminOrder> => {
    const response = await authFetch(`/api/orders/${encodeURIComponent(id)}/price`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price }),
    });

    if (!response.ok) throw await readApiError(response);
    return response.json() as Promise<AdminOrder>;
};