import { Link,useNavigate,useParams } from "react-router-dom";
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import { useAuthFetch } from "../context/AuthContext";
import { updateProduct ,type ProductChanges} from "../services/adminProducts";
import { getProduct } from "../services/products";
import type { Product } from "../types";
import type { ProductFormState } from "../schemas/productform";
import ProductForm,{type ProductFormValues} from "../components/ProductForm";


function getChanges(product: Product, values: ProductFormValues): ProductChanges {
  const changes: ProductChanges = {};
  if (values.name !== product.name) changes.name = values.name;
  if (values.price !== product.price) changes.price = values.price;
  if (values.description !== product.description) changes.description = values.description;
  if (values.category !== product.category) changes.category = values.category;
  if (values.inStock !== product.inStock) changes.inStock = values.inStock;
  if ((values.image?.publicId ?? null) !== (product.image?.publicId ?? null)) {
  changes.image = values.image;
}
  return changes;
}

const toFormState = (product:Product):ProductFormState =>({
    name:product.name,
    price:String(product.price),
    description:product.description??'',
    category:product.category,
    inStock:product.inStock,
});

function AdminProductEdit() {
  const { id } = useParams<{ id: string }>();
  const authFetch = useAuthFetch();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const productQuery = useQuery({
    queryKey: ['product', id],
    queryFn: () => getProduct(id!),
    enabled: id !== undefined,
  });

  const updateMutation = useMutation({
    mutationFn: (changes: ProductChanges) => updateProduct(authFetch, id!, changes),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['product', id] }),
      ]);
      navigate('/admin/products');
    },
  });

  const handleSubmit = (values: ProductFormValues) => {
    if (!productQuery.data) return;

    const changes = getChanges(productQuery.data, values);
    if (Object.keys(changes).length === 0) {
      navigate('/admin/products'); // nothing to save
      return;
    }
    updateMutation.mutate(changes);
  };

  return (
    <section>
      <h1>Edit product</h1>
      <p>
        <Link to="/admin/products">← Back to products</Link>
      </p>

      {productQuery.isLoading && <p>Loading…</p>}

      {productQuery.isError && (
        <p role="alert">Couldn't load this product. It may have been deleted.</p>
      )}

      {productQuery.data && (
        <ProductForm
          key={productQuery.data.id}
          initialValues={toFormState(productQuery.data)}
          initialImage={productQuery.data.image}
          submitLabel="Save changes"
          isPending={updateMutation.isPending}
          error={updateMutation.error}
          onSubmit={handleSubmit}
        />
      )}
    </section>
  );
}

export default AdminProductEdit;