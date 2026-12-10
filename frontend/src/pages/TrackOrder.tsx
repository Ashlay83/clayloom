import { useState, type ChangeEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { trackOrder, OrderNotFoundError } from '../services/orders';
import { trackSchema, type TrackInput } from '../schemas/track';
import { useSearchParams } from 'react-router-dom';
import OrderResult from '../components/OrderResult';

type FieldErrors = Partial<Record<'code' | 'phone', string>>;

export default function TrackOrder() {
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState(() => searchParams.get('code') ?? '');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState<TrackInput | null>(null);

  const orderQuery = useQuery({
    queryKey: ['track', submitted?.code, submitted?.phone],
    queryFn: () => trackOrder(submitted!.code, submitted!.phone),
    enabled: submitted !== null,
    retry: (failureCount, error) =>
      !(error instanceof OrderNotFoundError) && failureCount < 2,
  });

  const handleSubmit = (event: ChangeEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = trackSchema.safeParse({ code, phone });

    if (!result.success) {
      const fieldErrors: FieldErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as 'code' | 'phone';
        fieldErrors[field] ??= issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setSubmitted(result.data);
  };

  return (
    <section className="flow-shell">
      <h1>Track your order</h1>
      <p className="flow-subtitle">
        Enter the order code from your confirmation and the phone number you used.
      </p>

      <form onSubmit={handleSubmit} className="surface-card checkout-form">
        <label htmlFor="code">
          Order code
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="CL-XXXXX"
            autoComplete="off"
            aria-invalid={!!errors.code}
          />
          {errors.code && <span className="field-error">{errors.code}</span>}
        </label>

        <label htmlFor="phone">
          Phone number
          <input
            id="phone"
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            autoFocus={code !== ''}
            aria-invalid={!!errors.phone}
          />
          {errors.phone && <span className="field-error">{errors.phone}</span>}
        </label>

        <button type="submit" className="btn-primary-pill" disabled={orderQuery.isFetching}>
          {orderQuery.isFetching ? 'Checking...' : 'Track order'}
        </button>
      </form>

      {orderQuery.isLoading && <p className="flow-subtitle">Looking up your order…</p>}

      {orderQuery.isError &&
        (orderQuery.error instanceof OrderNotFoundError ? (
          <div role="alert" className="form-error">
            We couldn't find an order with that code and phone number. Please check both and
            try again.
          </div>
        ) : (
          <div role="alert" className="form-error">
            Something went wrong on our side. Please try again in a moment.
          </div>
        ))}

      {orderQuery.data && (
        <div className="surface-card">
          <OrderResult order={orderQuery.data} />
        </div>
      )}
    </section>
  );
}