import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthFetch } from '../context/AuthContext';
import { createProduct, type ProductInput, } from '../services/adminProducts';
import ProductForm from '../components/ProductForm';



function AdminProductNew() {
  const authFetch = useAuthFetch();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const createMutation = useMutation({
    mutationFn: (input: ProductInput) => createProduct(authFetch, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      navigate('/admin/products');
    },
  });

  return (
    <section>
      <h1>Add product</h1>
      <ProductForm
        submitLabel="Add product"
        isPending={createMutation.isPending}
        error={createMutation.error}
        onSubmit={(values) =>
          createMutation.mutate({
            ...values,
            description: values.description || undefined,
            image: values.image ?? undefined,
          })
        }
      />
    </section>
  );
}

export default AdminProductNew;