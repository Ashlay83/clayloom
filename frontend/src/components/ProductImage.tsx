import type { Product } from '../types';
import { imageUrl } from '../utils/image';

type Props = {
  product: Product;
  width: number; // the largest size it will be shown at
};

function ProductImage({ product, width }: Props) {
  if (!product.image) {
    return <div className="product-image product-image-empty" aria-hidden="true" />;
  }

  const small = imageUrl(product.image.url, Math.round(width / 2));
  const large = imageUrl(product.image.url, width);

  return (
    <img
      className="product-image"
      src={large}
      srcSet={`${small} ${Math.round(width / 2)}w, ${large} ${width}w`}
      sizes={`(min-width: 700px) ${width}px, 100vw`}
      alt={product.name}
      loading="lazy"
    />
  );
}

export default ProductImage;