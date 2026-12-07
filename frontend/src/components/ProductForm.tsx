import {useState, type ChangeEvent, } from 'react';
import { productFormSchema,type ProductFormState } from '../schemas/productform';
import { PRODUCT_CATEGORIES, type ProductInput } from '../services/adminProducts';
import { ApiError } from '../services/error';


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
    submitLabel:string;
    isPending:boolean;
    error:Error|null;
    onSubmit:(values:ProductInput)=>void;
};

function ProductForm({initialValues,submitLabel,isPending,error,onSubmit}:Props){
    const [values,setValues]= useState<ProductFormState> (initialValues??EMPTY_FORM);
    const [errors,setErrors]= useState<FieldErrors>({});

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
        onSubmit(result.data);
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

      <button type="submit" disabled={isPending}>
        {isPending ? 'Saving…' : submitLabel}
      </button>
    </form>
    );
};

export default ProductForm;

