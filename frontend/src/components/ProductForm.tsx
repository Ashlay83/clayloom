import {useState, type ChangeEvent, } from 'react';
import { productFormSchema,type ProductFormState } from '../schemas/productform';
import { PRODUCT_CATEGORIES, type ProductInput } from '../services/adminProducts';
import { ApiError } from '../services/error';
import { useMutation } from '@tanstack/react-query';
import { useAuthFetch } from '../context/AuthContext';
import { uploadProductImage } from '../services/upload';
import type { ProductImage } from '../types';
import ImagePicker from './ImagePicker';


type FieldName = 'name'|'price'|'description'|'category';
type FieldErrors= Partial <Record<FieldName,string>>;

const EMPTY_FORM: ProductFormState = {
    name:'',
    price:'',
    description:'',
    category:'other',
    inStock:true,
};
type Props = {
  initialValues?: ProductFormState;
  initialImage?: ProductImage | undefined;
  submitLabel: string;
  isPending: boolean;
  error: Error | null;
  onSubmit: (values: ProductFormValues) => void;
};

const IMAGE_TYPES: string[] = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // same limit as the backend

export type ProductFormValues = Omit<ProductInput, 'image'> & { image: ProductImage | null };

function ProductForm({initialValues,initialImage,submitLabel,isPending,error,onSubmit}:Props){
    const [values,setValues]= useState<ProductFormState> (initialValues??EMPTY_FORM);
    const [errors,setErrors]= useState<FieldErrors>({});

    const authFetch = useAuthFetch();
    const [image, setImage] = useState<ProductImage | null>(initialImage ?? null);
    const [imageError, setImageError] = useState<string | null>(null);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadProductImage(authFetch, file),
    onSuccess: (uploaded) => {
      setImage(uploaded);
      setImageError(null);
    },
    onError: (err) => {
      setImageError(
        err instanceof ApiError
          ? err.message
          : "Couldn't upload the image. Check your connection and try again.",
      );
    },
  });

  const handleFile = (file: File) => {
    if (!IMAGE_TYPES.includes(file.type)) {
      setImageError('Choose a JPEG, PNG or WebP image');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('Image is too large (5 MB at most)');
      return;
    }
    setImageError(null);
    uploadMutation.mutate(file);
  };

    const update =<K extends keyof ProductFormState>(key:K,value:ProductFormState[K])=>{
        setValues((current)=>({...current,[key]:value}))
    }

    const handleSubmit= (event:ChangeEvent<HTMLFormElement>)=>{
        event.preventDefault();

        const result = productFormSchema.safeParse(values);
        if(!result.success){
            const fieldErrors:FieldErrors={};
            for(const issue of result.error.issues){
                const field =issue.path[0]as FieldName;
                fieldErrors[field]??=issue.message;
            }
            setErrors(fieldErrors);
            return;
        }

        setErrors({});
        onSubmit({...result.data,image});
    };

    return(
        <form onSubmit={handleSubmit} noValidate>
      <div className="form-field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          value={values.name}
          onChange={(e) => update('name', e.target.value)}
          aria-invalid={!!errors.name}
        />
        {errors.name && <p className="field-error">{errors.name}</p>}
      </div>

      <div className="form-field">
        <label htmlFor="price">Price (₹)</label>
        <input
          id="price"
          inputMode="numeric"
          value={values.price}
          onChange={(e) => update('price', e.target.value)}
          aria-invalid={!!errors.price}
        />
        {errors.price && <p className="field-error">{errors.price}</p>}
      </div>

      <div className="form-field">
        <label htmlFor="category">Category</label>
        <select
          id="category"
          value={values.category}
          onChange={(e) => update('category', e.target.value as ProductFormState['category'])}
        >
          {PRODUCT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>
        <ImagePicker
          image={image}
          isUploading={uploadMutation.isPending}
          error={imageError}
          onSelect={handleFile}
          onRemove={() => setImage(null)}
        />

      <div className="form-field">
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          rows={4}
          value={values.description}
          onChange={(e) => update('description', e.target.value)}
          aria-invalid={!!errors.description}
        />
        {errors.description && <p className="field-error">{errors.description}</p>}
      </div>

      <div className="form-field">
        <label>
          <input
            type="checkbox"
            checked={values.inStock}
            onChange={(e) => update('inStock', e.target.checked)}
          />{' '}
          In stock
        </label>
      </div>

      {error && (
        <div className="field-error" role="alert">
          <p>
            {error instanceof ApiError
              ? error.message
              : "Couldn't save. Check your connection and try again."}
          </p>
          {error instanceof ApiError && error.details.length > 0 && (
            <ul>
              {error.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <button type="submit" disabled={isPending||uploadMutation.isPending}>
        {isPending ? 'Saving…' : submitLabel}
      </button>
    </form>
    );
};

export default ProductForm;

