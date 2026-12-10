import type { Product } from '../types';

export function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function productPath(product: Pick<Product, 'id' | 'name'>): string {
  const slug = toSlug(product.name);
  return slug ? `/products/${slug}--${product.id}` : `/products/${product.id}`;
}

export function extractProductId(param: string | undefined): string | undefined {
  if (!param) return undefined;
  const splitIndex = param.lastIndexOf('--');
  return splitIndex === -1 ? param : param.slice(splitIndex + 2);
}