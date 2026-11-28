import { createContext,useContext,useState,type ReactNode } from "react";
import type { LoginResponse } from "../services/auth";
import { useQueryClient } from '@tanstack/react-query';
import { UnauthorizedError } from '../services/error';

type AuthUser= LoginResponse;

type AuthContextValue = {
    user:AuthUser|null;
    signIn:(user:AuthUser)=>void;
    signOut:()=>void;
};

const STORAGE_KEY= 'clayloom-admin';

function isAuthUser(value:unknown):value is AuthUser {
    return (
        typeof value==='object'&&
        value!==null&&
        'token'in value &&
        typeof value.token ==='string' &&
        'username' in value &&
        typeof value.username ==='string'
    );
}

function loadUser(): AuthUser |null {
    try{
        const raw = localStorage.getItem(STORAGE_KEY);
        if(!raw)return null;
        const parsed:unknown = JSON.parse(raw);
        return isAuthUser(parsed)?parsed:null;

    }catch{
        return null;
    }
}

const AuthContext = createContext<AuthContextValue |null>(null);

export function AuthProvider({children}:{children:ReactNode}){
    const [user,setUser]=useState<AuthUser|null>(loadUser);
    const queryClient = useQueryClient();

    const signIn =(newUser:AuthUser)=>{
        localStorage.setItem(STORAGE_KEY,JSON.stringify(newUser));
        setUser(newUser);
    };

    const signOut = () => {
    localStorage.removeItem(STORAGE_KEY);
    queryClient.clear();
    setUser(null);
  };

    return(
        <AuthContext.Provider value ={{user,signIn,signOut}}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(){
    const context = useContext(AuthContext);
    if(!context){
        throw new Error('useAuth must be used inside <AuthProvider>');
    }

    return context;
}

export type AuthFetch = (url: string, init?: RequestInit) => Promise<Response>;

export function useAuthFetch(): AuthFetch {
  const { user, signOut } = useAuth();

  return async (url, init = {}) => {
    const headers = new Headers(init.headers);
    if (user) {
      headers.set('Authorization', `Bearer ${user.token}`);
    }

    const response = await fetch(url, { ...init, headers });

    if (response.status === 401) {
      signOut();
      throw new UnauthorizedError();
    }
    return response;
  };
}