import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../utils/format';
import { productPath } from '../utils/slug';

export default function Cart() {
  const { items, total, setQuantity, removeItem, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <section className="flow-shell flow-empty">
        <h1>Your cart</h1>
        <p className="flow-subtitle">Your cart is empty.</p>
        <Link className="btn-primary-pill" to="/">
          Browse the shop
        </Link>
      </section>
    );
  }

  return (
    <section className="flow-shell">
      <div className="flow-header">
        <h1>Your cart</h1>
        <button type="button" className="btn-ghost-pill" onClick={clearCart}>
          Clear cart
        </button>
      </div>

      <ul className="cart-list">
        {items.map((item) => (
          <li key={item.productId} className="cart-item">
            <div className="cart-item-info">
              <Link to={productPath({ id: item.productId, name: item.name })}>
                {item.name}
              </Link>
              <span className="cart-unit-price">{formatPrice(item.price)} each</span>
            </div>

            <input
              className="qty-input"
              type="number"
              min={1}
              max={50}
              value={item.quantity}
              aria-label={`Quantity for ${item.name}`}
              onChange={(e) => {
                const value = e.target.valueAsNumber;
                if (!Number.isNaN(value)) setQuantity(item.productId, value);
              }}
            />

            <span className="cart-line-total">{formatPrice(item.price * item.quantity)}</span>

            <button
              type="button"
              className="btn-ghost-pill"
              onClick={() => removeItem(item.productId)}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <div className="cart-summary-card">
        <div className="cart-total-row">
          <span>Total</span>
          <strong>{formatPrice(total)}</strong>
        </div>
        <Link className="btn-primary-pill" to="/checkout">
          Proceed to checkout
        </Link>
      </div>
    </section>
  );
}