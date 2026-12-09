import type { ProductImage } from "../types";
import { imageUrl } from "../utils/image";

type Props ={
    image:ProductImage |null;
    isUploading:boolean;
    error:string |null;
    onSelect:(file:File)=>void;
    onRemove:()=>void;
};

function ImagePicker({image,isUploading,error,onSelect,onRemove}:Props){

return (
    <div className="form-field">
      <label htmlFor="image">{image ? 'Replace photo' : 'Photo'}</label>

      {image && (
        <div className="image-preview">
          <img src={imageUrl(image.url, 300)} alt="Product preview" />
          <button type="button" onClick={onRemove}>
            Remove photo
          </button>
        </div>
      )}

      <input
        id="image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={isUploading}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onSelect(file);
          event.target.value = ''; // allow choosing the same file again
        }}
      />

      {isUploading && <p>Uploading…</p>}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default ImagePicker;