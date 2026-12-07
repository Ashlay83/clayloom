import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getProducts } from '../services/products';
import AdminProductRow from '../components/AdminProductRow';

function AdminProducts() {
  const productsQuery = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  });

  const products = [...(productsQuery.data ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return (
    <section>
      <div className="admin-page-header">
        <h1>Products</h1>
        <Link to="/admin/products/new">Add product</Link>
      </div>

      {productsQuery.isLoading && <p>Loading products…</p>}

      {productsQuery.isError && (
        <p role="alert">
          Couldn't load products.{' '}
          <button type="button" onClick={() => productsQuery.refetch()}>Try again</button>
        </p>
      )}

      {productsQuery.data && products.length === 0 && <p>No products yet.</p>}

      <ul className="admin-products">
        {products.map((product) => (
          <AdminProductRow key={product.id} product={product} />
        ))}
      </ul>
    </section>
  );
}

export default AdminProducts;