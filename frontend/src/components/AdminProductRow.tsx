import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthFetch } from '../context/AuthContext';
import { updateProduct,deleteProduct } from '../services/adminProducts';
import type { Product } from '../types';
import { formatPrice } from '../utils/format';


type Props = {
  product: Product;
};

function AdminProductRow({ product }: Props) {
  const authFetch = useAuthFetch();
  const queryClient = useQueryClient();

  const stockMutation = useMutation({
    mutationFn: () => updateProduct(authFetch, product.id, { inStock: !product.inStock }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  });
  const deleteMutation = useMutation({
    mutationFn: () => deleteProduct(authFetch, product.id),
    onSuccess: () => queryClient.removeQueries({ queryKey: ['product', product.id] }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  });

  const handleDelete = () => {
    const ok = window.confirm(
      `Delete "${product.name}"? This can't be undone. Orders that already include it are not affected.`,
    );
    if (ok) deleteMutation.mutate();
  };

  const busy = stockMutation.isPending || deleteMutation.isPending;

  return (
    <li className="admin-product">
      <div className="admin-product-main">
        <strong>{product.name}</strong>
        <span className={`badge ${product.inStock ? 'badge-instock' : 'badge-soldout'}`}>
          {product.inStock ? 'In stock' : 'Sold out'}
        </span>
      </div>

      <p>
        {formatPrice(product.price)} · {product.category}
      </p>

      <div className="admin-product-actions">
        <button type="button" onClick={() => stockMutation.mutate()} disabled={busy}>
          {product.inStock ? 'Mark sold out' : 'Mark in stock'}
        </button>
        <Link to={`/admin/products/${product.id}/edit`}>Edit</Link>
        <button type="button" className="danger" onClick={handleDelete} disabled={busy}>
          Delete
        </button>
      </div>

      {(stockMutation.isError || deleteMutation.isError) && (
        <p className="field-error" role="alert">
          {(stockMutation.error ?? deleteMutation.error)?.message}
        </p>
      )}
    </li>
  );
}

export default AdminProductRow;