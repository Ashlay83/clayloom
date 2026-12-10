import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { getProducts } from '../services/products';
import ShelfItem from '../components/ShelfItem';
import type { Product } from '../types';

const TABS: { value: Product['category']; label: string }[] = [
  { value: 'keychain', label: 'Keychains' },
  { value: 'crochet', label: 'Crochet' },
  { value: 'other', label: 'Other' },
];

const Catalog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: products, isPending, isError, error } = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  });

  if (isPending) return <p className="catalog-status">Loading products...</p>;
  if (isError) return <p className="catalog-status">Could not load products: {error.message}</p>;

  const selected =
    TABS.find((tab) => tab.value === searchParams.get('category'))?.value ?? 'keychain';
  const shown = products.filter((product) => product.category === selected);

  return (
    <section className="catalog">
      <div className="category-pill" role="group" aria-label="Product categories">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            aria-pressed={tab.value === selected}
            onClick={() => setSearchParams({ category: tab.value }, { replace: true })}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="catalog-status">Nothing here yet.</p>
      ) : (
        <div className="shelf">
          {shown.map((product) => (
            <ShelfItem key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
};

export default Catalog;