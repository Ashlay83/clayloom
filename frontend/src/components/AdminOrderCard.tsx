import type { AdminOrder } from "../services/adminOrders";
import { formatDate,formatPrice } from "../utils/format";
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthFetch } from '../context/AuthContext';
import { updateOrderStatus,setOrderPrice } from '../services/adminOrders';
import type { OrderStatus } from '../services/orders';
import { ACTION_LABELS, ALLOWED_TRANSITIONS, STATUS_INFO } from '../utils/orderStatus';
import { toWhatsAppNumber, whatsappLink } from '../utils/contact';
import { imageUrl } from '../utils/image';
import { useState, type ChangeEvent, } from 'react';
import { CATEGORY_LABELS } from '../schemas/customOrder';


type Props ={
    order: AdminOrder;
}

function AdminOrderCard({order}:Props){
  const hasUnpriced = order.items.some((item) => item.unitPrice === undefined);
  const total = hasUnpriced
    ? null
    : order.items.reduce((sum, item) => sum + (item.unitPrice ?? 0) * item.quantity, 0);
  const customItems = order.items.filter((item) => !item.productId);

  const authFetch = useAuthFetch();
  const queryClient = useQueryClient();

  const statusMutation = useMutation({
    mutationFn: (next: OrderStatus) => updateOrderStatus(authFetch, order.id, next),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
  });

  const handleMove = (next: OrderStatus) => {
    if (next === 'cancelled' && !window.confirm(`Cancel order ${order.code}?`)) return;
    statusMutation.mutate(next);
  };

  const [priceInput, setPriceInput] = useState('');
  const [priceError, setPriceError] = useState<string | null>(null);

  const currentPrice = customItems[0]?.unitPrice;
  const canQuote = order.status === 'new' && customItems.length > 0;

  const priceMutation = useMutation({
    mutationFn: (price: number) => setOrderPrice(authFetch, order.id, price),
    onSuccess: () => setPriceInput(''),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
  });

  const handleSetPrice = (e: ChangeEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = priceInput.trim();
    const price = Number(text);

    if (!/^\d+$/.test(text) || price < 1 || price > 1_000_000) {
      setPriceError('Enter a whole number of rupees between 1 and 10,00,000');
      return;
    }

    setPriceError(null);
    priceMutation.mutate(price);
  };

    return (
    <article className="admin-order">
      <header>
        <strong>{order.code}</strong>
        <span className={`badge badge-${order.status}`}>{STATUS_INFO[order.status].label}</span>
      </header>

      <p>
        {formatDate(order.createdAt)} · {order.customer.name}
      </p>

        <ul>
          {order.items.map((item, index) => (
            <li key={`${item.name}-${index}`}>
              {item.name} × {item.quantity}
              {item.productId && item.customNote && <small> ({item.customNote})</small>}
              {item.unitPrice === undefined && <small> · price pending</small>}
            </li>
          ))}
        </ul>

      <p>
        Total {total === null ? 'pending' : formatPrice(total)} · {order.paid ? 'Paid' : 'Not paid'}
      </p>
        <details className="order-details">
          <summary>Details</summary>

          <dl>
            <dt>Phone</dt>
            <dd>{order.customer.phone}</dd>

            <dt>Address</dt>
            <dd className="multiline">{order.customer.address}</dd>

            {order.notes && (
              <>
                <dt>Customer notes</dt>
                <dd className="multiline">{order.notes}</dd>
              </>
            )}

            {customItems.map((item, index) => (
              <div key={`custom-${index}`}>
                {item.customCategory && (
                  <>
                    <dt>Type</dt>
                    <dd>
                      {CATEGORY_LABELS[item.customCategory]}
                      {item.customCategory === 'other' && item.otherType ? `: ${item.otherType}` : ''}
                    </dd>
                  </>
                  )}
                <dt>Request</dt>
                <dd className="multiline">{item.customNote}</dd>

                {item.budget !== undefined && (
                  <>
                    <dt>Customer budget</dt>
                    <dd>{formatPrice(item.budget)}</dd>
                  </>
                )}

                {item.referencePhotos && item.referencePhotos.length > 0 && (
                  <>
                    <dt>Reference photos</dt>
                    <dd className="reference-photos">
                      {item.referencePhotos.map((photo) => (
                        <a key={photo.publicId} href={photo.url} target="_blank" rel="noopener noreferrer">
                          <img src={imageUrl(photo.url, 200)} alt="Customer reference" />
                        </a>
                      ))}
                    </dd>
                  </>
                )}
              </div>
            ))}
            <dt>Last updated</dt>
            <dd>{formatDate(order.updatedAt)}</dd>
          </dl>

          <div className="contact-links">
            <a href={whatsappLink(order)} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a href={`tel:+${toWhatsAppNumber(order.customer.phone)}`}>Call</a>
          </div>
        </details>
        {canQuote && (
          <form onSubmit={handleSetPrice} className="price-form">
            <label>
              {currentPrice === undefined ? 'Set price (₹)' : 'Change price (₹)'}
              <input
                inputMode="numeric"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                placeholder={currentPrice === undefined ? '' : String(currentPrice)}
              />
            </label>
            <button type="submit" disabled={priceMutation.isPending}>
              Save price
            </button>
            {priceError && <p className="field-error" role="alert">{priceError}</p>}
            {priceMutation.isError && (
              <p className="field-error" role="alert">{priceMutation.error.message}</p>
            )}
          </form>
        )}
        {ALLOWED_TRANSITIONS[order.status].length > 0 && (
          <div className="order-actions">
            {ALLOWED_TRANSITIONS[order.status]
              .filter((next) => !(next === 'confirmed' && hasUnpriced))
              .map((next) => (
              <button
                key={next}
                type="button"
                className={next === 'cancelled' ? 'danger' : undefined}
                disabled={statusMutation.isPending}
                onClick={() => handleMove(next)}
              >
                {ACTION_LABELS[next]}
              </button>
            ))}
          </div>
        )}

        {statusMutation.isError && (
          <p className="field-error" role="alert">
            {statusMutation.error.message}
          </p>
        )}
    </article>
  );
}
export default AdminOrderCard;