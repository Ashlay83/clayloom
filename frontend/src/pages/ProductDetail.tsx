import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getProduct, getProducts } from '../services/products';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../utils/format';
import { extractProductId, productPath } from '../utils/slug';
import ProductImage from '../components/ProductImage';

export default function ProductDetail() {
  const { id: rawParam } = useParams();
  const id = extractProductId(rawParam);
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  // Reset "Added" feedback when navigating to next/previous product
  useEffect(() => {
    setAdded(false);
  }, [id]);

  const { data: product, isPending, isError, error } = useQuery({
    queryKey: ['products', id],
    queryFn: () => getProduct(id!),
    enabled: id !== undefined,
    retry: false,
  });

  // Reuse cached catalog list (or fetch if opened directly) for prev/next arrows
  const { data: allProducts } = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  });

  if (isPending) return <p className="catalog-status">Loading...</p>;
  if (isError || !product) {
    return (
      <div className="catalog-status">
        <p>{error?.message ?? 'Product not found'}</p>
        <Link to="/">Back to the shop</Link>
      </div>
    );
  }

  const siblings = (allProducts ?? []).filter((p) => p.category === product.category);
  const currentIndex = siblings.findIndex((p) => p.id === product.id);
  const hasSiblings = siblings.length > 1 && currentIndex !== -1;
  const prevProduct = hasSiblings
    ? siblings[(currentIndex - 1 + siblings.length) % siblings.length]
    : undefined;
  const nextProduct = hasSiblings
    ? siblings[(currentIndex + 1) % siblings.length]
    : undefined;

  return (
    <section className="product-page">
      <Link className="back-pill" to={`/?category=${product.category}`}>
        ← Back to {product.category}
      </Link>

      <article className={`product-stage-card category-${product.category}`}>
        {/* Left column: soft coloured studio panel with large PNG cutout */}
        <div className="product-visual-panel">
          <div className="product-visual-glow" aria-hidden="true" />
          <ProductImage product={product} width={800} />
        </div>

        {/* Right column: title, price, thumbnail + prev/next arrows, description, CTA */}
        <div className="product-info-panel">
          <div className="product-info-top">
            <span className="product-category">{product.category}</span>
            {!product.inStock && <span className="badge badge-soldout">Sold out</span>}
          </div>

          <h1 className="product-title">{product.name}</h1>
          <p className="product-price-lg">{formatPrice(product.price)}</p>

          <div className="product-switcher" aria-label="Browse items in this category">
            <button
              type="button"
              className="arrow-pill"
              disabled={!prevProduct}
              onClick={() => prevProduct && navigate(productPath(prevProduct))}
              aria-label={prevProduct ? `Previous: ${prevProduct.name}` : 'No previous item'}
              title={prevProduct?.name}
            >
              ←
            </button>

            <div className="switcher-thumb">
              <ProductImage product={product} width={200} />
            </div>

            <button
              type="button"
              className="arrow-pill"
              disabled={!nextProduct}
              onClick={() => nextProduct && navigate(productPath(nextProduct))}
              aria-label={nextProduct ? `Next: ${nextProduct.name}` : 'No next item'}
              title={nextProduct?.name}
            >
              →
            </button>
          </div>

          <p className="product-bio">{product.description}</p>

          <div className="product-cta-group">
            {product.inStock ? (
              <button
                type="button"
                className="btn-primary-pill"
                onClick={() => {
                  addItem(product);
                  setAdded(true);
                }}
              >
                {added ? 'Added to cart ✓' : 'Add to cart'}
              </button>
            ) : (
              <button type="button" className="btn-primary-pill" disabled>
                Sold out
              </button>
            )}

            {added && (
              <p className="added-hint">
                In your bag — <Link to="/cart">View cart</Link>
              </p>
            )}
          </div>
        </div>
      </article>
    </section>
  );
}