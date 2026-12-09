import { useState, type ChangeEvent,  } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { createCustomOrder } from '../services/orders';
import { ApiError } from '../services/error';
import { validateCustomOrder, CUSTOM_CATEGORIES, CATEGORY_LABELS, type CustomCategory, type CustomOrderErrors } from '../schemas/customOrder';
import ReferencePhotoPicker from '../components/ReferencePhotoPicker';
import { uploadCustomPhoto, type ReferencePhoto } from '../services/upload';

const MAX_PHOTOS =3;

type FormState = {
    category: CustomCategory | '';
    otherType: string;
    name: string;
    phone: string;
    address: string;
    description: string;
    budget: string;
    notes: string;
};

const DESCRIPTION_HINTS: Record<CustomCategory, string> = {
    hamper: 'e.g. a birthday hamper with a small amigurumi, two keychains and a card',
    keychain: 'e.g. 20 matching keychains for a wedding, in pastel colours',
    crochet: 'e.g. a crochet bag in dusty pink, about 25 cm wide',
    other: 'Describe what you would like made',
};

export default function CustomOrder() {
    const navigate = useNavigate();
    const [form, setForm] = useState<FormState>({
        category: '',
        otherType: '',
        name: '',
        phone: '',
        address: '',
        description: '',
        budget: '',
        notes: '',
    });
    const [errors, setErrors] = useState<CustomOrderErrors>({});
    const [photos, setPhotos] = useState<ReferencePhoto[]>([]);

    const mutation = useMutation({
        mutationFn: createCustomOrder,
        onSuccess: (data) => {
            navigate('/order-confirmation', { state: { code: data.code, total: null } });
        },
    });

    const uploadMutation = useMutation({
    mutationFn: uploadCustomPhoto,
    onSuccess: (photo) => setPhotos((prev) => [...prev, photo]),
});

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSelectPhoto = (file: File) => {
    if (photos.length >= MAX_PHOTOS) return;
    uploadMutation.mutate(file);
};

    const handleRemovePhoto = (publicId: string) => {
        setPhotos((prev) => prev.filter((photo) => photo.publicId !== publicId));
    };

    const handleSubmit = (e: ChangeEvent<HTMLFormElement>) => {
        e.preventDefault();

        const result = validateCustomOrder(form);
        if (!result.ok) {
            setErrors(result.errors);
            return;
        }

        setErrors({});
        mutation.mutate({
            customer: {
                
                name: result.data.name,
                phone: result.data.phone,
                address: result.data.address,
            },
            category: result.data.category,
            otherType: result.data.category === 'other' ? result.data.otherType : undefined,
            description: result.data.description,
            budget: Number(result.data.budget),
            referencePhotos: photos, // photos get wired in 12.7f
            notes: result.data.notes || undefined,
        });
    };

    return (
        <section className="checkout">
                        <h1>Custom order</h1>
            <p>
                Tell us what you have in mind: a hamper, keychains, a crochet piece or
                something else. We'll message you on WhatsApp with a price before anything is made.
            </p>

            <form onSubmit={handleSubmit} className="checkout-form">
                                <fieldset className="category-options">
                    <legend>What would you like made?</legend>
                    {CUSTOM_CATEGORIES.map((option) => (
                        <label key={option}>
                            <input
                                type="radio"
                                name="category"
                                value={option}
                                checked={form.category === option}
                                onChange={handleChange}
                            />
                            {CATEGORY_LABELS[option]}
                        </label>
                    ))}
                    {errors.category && <span className="field-error">{errors.category}</span>}
                </fieldset>

                {form.category === 'other' && (
                    <label>
                        What kind of item?
                        <input
                            name="otherType"
                            value={form.otherType}
                            onChange={handleChange}
                            placeholder="e.g. flowers, a building, a plushie"
                            aria-invalid={Boolean(errors.otherType)}
                        />
                        {errors.otherType && <span className="field-error">{errors.otherType}</span>}
                    </label>
                )}
                <label>
                    Name
                    <input name="name" value={form.name} onChange={handleChange} autoComplete="name" aria-invalid={Boolean(errors.name)} />
                    {errors.name && <span className="field-error">{errors.name}</span>}
                </label>

                <label>
                    Phone (WhatsApp)
                    <input name="phone" type="tel" value={form.phone} onChange={handleChange} autoComplete="tel" aria-invalid={Boolean(errors.phone)} />
                    {errors.phone && <span className="field-error">{errors.phone}</span>}
                </label>

                <label>
                    Delivery address
                    <textarea name="address" value={form.address} onChange={handleChange} rows={3} autoComplete="street-address" aria-invalid={Boolean(errors.address)} />
                    {errors.address && <span className="field-error">{errors.address}</span>}
                </label>
                <label>
                    Describe what you'd like
                    <textarea
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        rows={4}
                        placeholder={DESCRIPTION_HINTS[form.category || 'other']}
                        aria-invalid={Boolean(errors.description)}
                    />
                    {errors.description && <span className="field-error">{errors.description}</span>}
                </label>
                

                <label>
                    Your budget for the order(₹)
                    <input name="budget" inputMode="numeric" value={form.budget} onChange={handleChange} aria-invalid={Boolean(errors.budget)} />
                    {errors.budget && <span className="field-error">{errors.budget}</span>}
                </label>

                <ReferencePhotoPicker
                    photos={photos}
                    maxPhotos={MAX_PHOTOS}
                    isUploading={uploadMutation.isPending}
                    error={uploadMutation.error?.message ?? null}
                    onSelect={handleSelectPhoto}
                    onRemove={handleRemovePhoto}
                />

                <label>
                    Notes (optional)
                    <textarea name="notes" value={form.notes} onChange={handleChange} rows={2} />
                    {errors.notes && <span className="field-error">{errors.notes}</span>}
                </label>

                <button type="submit" disabled={mutation.isPending||uploadMutation.isPending}>
                    {mutation.isPending ? 'Sending...' : 'Send request'}
                </button>

                {mutation.isError && (
                    <div role="alert" className="form-error">
                        <p>{mutation.error.message}</p>
                        {mutation.error instanceof ApiError && mutation.error.details.length > 0 && (
                            <ul>
                                {mutation.error.details.map((detail) => (
                                    <li key={detail}>{detail}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </form>
        </section>
    );
}