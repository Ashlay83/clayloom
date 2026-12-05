import type { AdminOrder } from "../services/adminOrders";
import { formatDate,formatPrice } from "../utils/format";
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthFetch } from '../context/AuthContext';
import { updateOrderStatus } from '../services/adminOrders';
import type { OrderStatus } from '../services/orders';
import { ACTION_LABELS, ALLOWED_TRANSITIONS, STATUS_INFO } from '../utils/orderStatus';
import { toWhatsAppNumber, whatsappLink } from '../utils/contact';

type Props ={
    order: AdminOrder;
}

function AdminOrderCard({order}:Props){
    const total = order.items.reduce((sum,item)=>sum+item.unitPrice*item.quantity,0);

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
          <li key={`${item.productId}-${index}`}>
            {item.name} × {item.quantity}
            {item.customNote && <small> ({item.customNote})</small>}
          </li>
        ))}
      </ul>

      <p>
        Total {formatPrice(total)} · {order.paid ? 'Paid' : 'Not paid'}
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
        {ALLOWED_TRANSITIONS[order.status].length > 0 && (
          <div className="order-actions">
            {ALLOWED_TRANSITIONS[order.status].map((next) => (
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