import { Router } from 'express';
import { Order, type IOrder , OrderStatus,type CustomCategory} from '../models/order.js';
import { Product } from '../models/product.js';
import { requireAuth } from '../middlewares/auth.js';
import { createOrderSchema,createCustomOrderSchema,updateStatusSchema,setPriceSchema} from '../schemas/order.js';
import { canTransition } from '../utils/orderStatus.js';
import { generateOrderCode } from '../utils/orderCode.js';
import { customOrderLimiter, orderLimiter, trackLimiter } from '../middlewares/rateLimit.js';



const router = Router();

// Retries with a new code if two orders ever get the same one (error code 11000 = duplicate key)
async function createOrder(data: Pick<IOrder, 'customer' | 'items' | 'notes'>) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await Order.create({ ...data, code: generateOrderCode() });
    } catch (error) {
      const isDuplicate = (error as { code?: number }).code === 11000;
      if (!isDuplicate || attempt >= 3) throw error;
    }
  }
}
const CUSTOM_ITEM_NAMES: Record<CustomCategory, string> = {
  hamper: 'Custom hamper',
  keychain: 'Custom keychain',
  crochet: 'Custom crochet piece',
  other:'Custom Order'
};

// PUBLIC: customer places an order
router.post('/',orderLimiter, async (req, res) => {
  const input = createOrderSchema.parse(req.body);

  const ids: string[] = [];
  for (const item of input.items) {
    if (!item.productId) {
      res.status(400).json({ error: 'Custom items are not supported yet' });
      return;
    }
    ids.push(item.productId);
  }

  const products = await Product.find({ _id: { $in: ids }, inStock: true });
  const byId = new Map(products.map((p) => [p.id, p]));

  const items = [];
  for (const item of input.items) {
    const product = byId.get(item.productId!);
    if (!product) {
      res.status(400).json({ error: `Product ${item.productId} is not available` });
      return;
    }
    items.push({
      productId: product._id,
      name: product.name,         // snapshot from the database,
      unitPrice: product.price,   // never trust a price from the client
      quantity: item.quantity,
      customNote: item.customNote,
    });
  }

  const order = await createOrder({ customer: input.customer, items, notes: input.notes });
  const total = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  res.status(201).json({ code: order.code, total });
});

// PUBLIC: customer sends a custom (hamper) request. No price yet: the admin quotes it later.
router.post('/custom',customOrderLimiter, async (req, res) => {
  const input = createCustomOrderSchema.parse(req.body);
  const itemName =
    input.category === 'other' && input.otherType
      ? `Custom ${input.otherType}`
      : CUSTOM_ITEM_NAMES[input.category];
  const order = await createOrder({
    customer: input.customer,
    items: [
      {
        name: itemName,
        customCategory: input.category,
        otherType: input.category === 'other' ? input.otherType : undefined,
        quantity: 1,
        customNote: input.description,
        budget: input.budget,
        referencePhotos: input.referencePhotos,
      },
    ],
    notes: input.notes,
  });

  res.status(201).json({ code: order.code });
});

// ADMIN: list orders, optional ?status=new, newest first
router.get('/',requireAuth, async (req, res) => {
  const { status } = req.query;
  const filter: { status?: OrderStatus } = {};

  if (typeof status === 'string') {
    if (!Object.values(OrderStatus).includes(status as OrderStatus)) {
      res.status(400).json({ error: 'Invalid status filter' });
      return;
    }
    filter.status = status as OrderStatus;
  }

  const orders = await Order.find(filter).sort({ createdAt: -1 });
  res.json(orders);
});

// PUBLIC: customer tracks an order with code + phone
router.get('/track/:code',trackLimiter, async (req, res) => {
  const { phone } = req.query;
  const order =
    typeof phone === 'string'
      ? await Order.findOne({
          code: String(req.params.code).toUpperCase(),
          'customer.phone': phone.trim(),
        })
      : null;

  if (!order) {
    // same message for a wrong code and a wrong phone
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  const items = order.items.map((item) => ({
    name: item.name,
    quantity: item.quantity,
    unitPrice: item.unitPrice ?? null, // null = "to be quoted"
    customNote: item.customNote ?? null,
    isCustom: !item.productId,
  }));

  // null while any item still has no price
  const total = items.some((i) => i.unitPrice === null)
    ? null
    : items.reduce((sum, i) => sum + (i.unitPrice ?? 0) * i.quantity, 0);

  res.json({
    code: order.code,
    status: order.status,
    paid: order.paid,
    items,
    total,
    createdAt: (order as any).createdAt,
  });
});

// ADMIN: change status, following the allowed transitions
router.patch('/:id/status', requireAuth, async (req, res) => {
  const { status: newStatus } = updateStatusSchema.parse(req.body);

  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  if (!canTransition(order.status, newStatus)) {
    res.status(400).json({ error: `Cannot move order from ${order.status} to ${newStatus}` });
    return;
  }
  

    const hasUnpricedItem = order.items.some((i) => i.unitPrice === undefined);
  if (newStatus === OrderStatus.Confirmed && hasUnpricedItem) {
    res.status(400).json({ error: 'Set a price before confirming this order' });
    return;
  }

  order.status = newStatus;
  await order.save();
  res.json(order);
});

// ADMIN: set (or change) the price of a custom request while it is still "new"
router.patch('/:id/price', requireAuth, async (req, res) => {
  const { price } = setPriceSchema.parse(req.body);

  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const item = order.items.find((i) => !i.productId);
  if (!item) {
    res.status(400).json({ error: 'Only custom requests can be priced' });
    return;
  }

  if (order.status !== OrderStatus.New) {
    res.status(400).json({ error: 'The price can only be changed while the request is new' });
    return;
  }

  item.unitPrice = price;
  await order.save();
  res.json(order);
});

export { router };