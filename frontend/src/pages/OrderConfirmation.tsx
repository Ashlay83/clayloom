import { Link, useLocation } from 'react-router-dom';
import { formatPrice } from '../utils/format';

type ConfirmationState = { code: string; total: number | null };

function isConfirmationState(value: unknown): value is ConfirmationState {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    typeof value.code === 'string' &&
    'total' in value &&
    (value.total === null || typeof value.total === 'number')
  );
}

export default function OrderConfirmation() {
  const { state } = useLocation();

  if (!isConfirmationState(state)) {
    return (
      <section className="flow-shell flow-empty">
        <h1>No recent order</h1>
        <p className="flow-subtitle">There's no order to show here.</p>
        <Link className="btn-primary-pill" to="/">
          Back to the shop
        </Link>
      </section>
    );
  }

  return (
    <section className="flow-shell">
      <div className="surface-card confirmation-card">
        <span className="product-category">
          {state.total === null ? 'Custom request' : 'Order placed'}
        </span>
        <h1>
          {state.total === null
            ? 'Thank you, your request is received!'
            : 'Thank you, your order is placed!'}
        </h1>

        <div className="order-code-box">
          <span className="order-code-label">Your order code</span>
          <p className="order-code">{state.code}</p>
        </div>

        {state.total === null ? (
          <p className="flow-subtitle">
            We'll message you on WhatsApp with a price. Nothing is charged until you agree.
          </p>
        ) : (
          <p className="cart-total">Total: {formatPrice(state.total)}</p>
        )}

        <p className="flow-subtitle">
          Save this code. You'll need it, along with the phone number you ordered with, to
          check your order's status. We'll also contact you on WhatsApp to confirm and share
          payment details.
        </p>

        <div className="confirmation-actions">
          <Link className="btn-primary-pill" to={`/track?code=${encodeURIComponent(state.code)}`}>
            Track this order
          </Link>
          <Link className="btn-ghost-pill" to="/">
            Continue shopping
          </Link>
        </div>
      </div>
    </section>
  );
}