// src/types.ts
export type ProductImage = {url:string;publicId:string};

export type Product = {
  id: string;
  name: string;
  price: number;
  description: string;
  category: 'crochet' | 'keychain' | 'other';
  inStock: boolean;
  image?:ProductImage|undefined;

};