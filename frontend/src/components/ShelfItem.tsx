import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { formatPrice } from '../utils/format';
import { productPath } from '../utils/slug';
import ProductImage from './ProductImage';

function ShelfItem({ product }: { product: Product }) {
  return (
    <Link
      className={product.inStock ? 'shelf-item' : 'shelf-item sold-out'}
      to={productPath(product)}
    >
      <div className="shelf-art">
        <ProductImage product={product} width={500} />
      </div>
      <div className="shelf-meta">
        <h3>{product.name}</h3>
        <p>{formatPrice(product.price)}</p>
        {!product.inStock && <span className="badge">Sold out</span>}
      </div>
    </Link>
  );
}

export default ShelfItem;