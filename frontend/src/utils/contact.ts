import type { AdminOrder } from '../services/adminOrders';
import { formatPrice } from './format';

// WhatsApp links need the number in full international form, digits only
export const toWhatsAppNumber = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
};

const messageFor = (order: AdminOrder): string => {
  const hello = `Hi ${order.customer.name}, this is Clayloom about your order ${order.code}.`;

  switch (order.status) {
    case 'new': {
      const custom = order.items.find((item) => !item.productId);
      if (custom && custom.unitPrice === undefined) {
        return `${hello} Thank you for your request: ${custom.name}. I'd love to share a price with you.`;
      }
      if (custom && custom.unitPrice !== undefined) {
        return `${hello} The price for your request (${custom.name}) is ${formatPrice(custom.unitPrice)}. Shall I go ahead?`;
      }
      return `${hello} Thank you for ordering! I'm just confirming the details with you.`;
    }
    case 'ready':
      return `${hello} Your order is ready to be sent.`;
    case 'shipped':
      return `${hello} Your order has been shipped and is on its way.`;
    default:
      return `${hello} Just sending you a quick update.`;
  }
};

export const whatsappLink = (order: AdminOrder): string =>
  `https://wa.me/${toWhatsAppNumber(order.customer.phone)}?text=${encodeURIComponent(messageFor(order))}`;