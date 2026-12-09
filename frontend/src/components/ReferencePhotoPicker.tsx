import type { ReferencePhoto } from "../services/upload";
import { imageUrl } from "../utils/image";


type Props = {
    photos:ReferencePhoto[];
    maxPhotos:number;
    isUploading:boolean;
    error:string|null;
    onSelect:(file:File)=>void;
    onRemove:(publicId:string)=>void;
};

function ReferencePhotoPicker({ photos, maxPhotos, isUploading, error, onSelect, onRemove }: Props) {
    const isFull = photos.length >= maxPhotos;

    return (
        <div className="form-field">
            <label htmlFor="reference-photo">
                Reference photos (optional, up to {maxPhotos})
            </label>

            {photos.length > 0 && (
                <ul className="photo-previews">
                    {photos.map((photo, index) => (
                        <li key={photo.publicId}>
                            <img src={imageUrl(photo.url, 200)} alt={`Reference photo ${index + 1}`} />
                            <button type="button" onClick={() => onRemove(photo.publicId)}>
                                Remove
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <input
                id="reference-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={isUploading || isFull}
                onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) onSelect(file);
                    event.target.value = ''; // allow choosing the same file again
                }}
            />

            {isFull && <p>You've added the maximum of {maxPhotos} photos.</p>}
            {isUploading && <p>Uploading…</p>}
            {error && (
                <p className="field-error" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}

export default ReferencePhotoPicker;