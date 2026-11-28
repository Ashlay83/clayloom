import { ApiError } from "./error";

export type LoginCredentials = {
    username:string;
    password:string;
};

export type LoginResponse ={
    token:string;
    username:string;
};

export class InvalidCredentialsError extends Error{
    constructor(){
        super('Invalid username or password');
        this.name = 'InvalidCredentialsError';

    }
}

export const login = async(credentials:LoginCredentials):Promise<LoginResponse>=>{
    const response = await fetch('/api/login',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(credentials),
    });

    if(response.status===401){
        throw new InvalidCredentialsError();

    }

    if(!response.ok){
        throw new ApiError(`Login Failed (${response.status})`);

    }
    return response.json()as Promise<LoginResponse>;
};