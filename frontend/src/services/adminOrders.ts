import {ApiError} from './error'
import type {OrderStatus} from './orders';
import {  type AuthFetch } from '../context/AuthContext';

export type AdminOrderItem ={
    productId:string;
    name:string;
    unitPrice:number;
    quantity:number;
    customNote?:string;
}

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

async function readError(response:Response):Promise<ApiError>{
    const body =(await response.json().catch(()=>null )) as {error?:string} | null;
    return new ApiError(body?.error??`Request failed(${response.status})`);

}

export const getAdminOrders = async(authFetch :AuthFetch, status?:OrderStatus,) : Promise<AdminOrder[]> =>{
    const query = status ? `?status=${encodeURIComponent(status)}`:'';
    const response= await authFetch(`/api/orders${query}`);

    if(!response.ok) throw await readError(response);
    return response.json() as Promise<AdminOrder[]>;
};

export const updateOrderStatus = async (authfetch:AuthFetch,id:string,status:OrderStatus): Promise<AdminOrder>=>{
    const response = await authfetch(`/api/orders/${encodeURIComponent(id)}/status`,{
        method:'PATCH',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({status}),
    });

    if(!response.ok) throw await readError(response);
    return response.json()as Promise<AdminOrder>;
}