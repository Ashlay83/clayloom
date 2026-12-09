import { describe, it, expect } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../app.js';
import { Order } from '../models/order.js';
import { Product } from '../models/product.js';
import { createProduct } from './helpers.js';

const customer = { name: 'Test Person', phone: '9876543210', address: '12 Fake Street, Kochi' };
const FAKE_ID = new mongoose.Types.ObjectId().toString();

const placeOrder = (body: unknown) => request(app).post('/api/orders').send(body as object);
const orderFor = (productId: string, quantity = 1) => ({
  customer,
  items: [{ productId, quantity }],
});

const badOrders: [string, Record<string, unknown>][] = [
  ['no customer details', { items: [{ productId: FAKE_ID, quantity: 1 }] }],
  ['a phone number that is too short', { customer: { ...customer, phone: '12345' }, items: [{ productId: FAKE_ID, quantity: 1 }] }],
  ['a one-letter name', { customer: { ...customer, name: 'A' }, items: [{ productId: FAKE_ID, quantity: 1 }] }],
  ['a very short address', { customer: { ...customer, address: 'abc' }, items: [{ productId: FAKE_ID, quantity: 1 }] }],
  ['an empty item list', { customer, items: [] }],
  ['a quantity of 0', { customer, items: [{ productId: FAKE_ID, quantity: 0 }] }],
  ['a quantity of 51', { customer, items: [{ productId: FAKE_ID, quantity: 51 }] }],
  ['a quantity with decimals', { customer, items: [{ productId: FAKE_ID, quantity: 1.5 }] }],
  ['a note that is too long', { customer, items: [{ productId: FAKE_ID, quantity: 1 }], notes: 'x'.repeat(1001) }],
];

describe('POST /api/orders (standard orders)', () => {
  it('places an order and returns its code and total', async () => {
    const product = await createProduct({ name: 'Pink bag', price: 450 });

    const response = await placeOrder({
      customer,
      items: [{ productId: product.id, quantity: 2, customNote: 'in blue' }],
      notes: 'Please wrap as a gift',
    });

    expect(response.status).toBe(201);
    expect(response.body.code).toMatch(/^CL-[A-Z2-9]{5}$/);
    expect(response.body.total).toBe(900);

    const saved = await Order.findOne({ code: response.body.code });
    expect(saved?.status).toBe('new');
    expect(saved?.paid).toBe(false);
    expect(saved?.customer.name).toBe('Test Person');
    expect(saved?.notes).toBe('Please wrap as a gift');
    expect(saved?.items).toHaveLength(1);
    expect(saved?.items[0]?.productId?.toString()).toBe(product.id);
    expect(saved?.items[0]?.name).toBe('Pink bag');
    expect(saved?.items[0]?.unitPrice).toBe(450);
    expect(saved?.items[0]?.quantity).toBe(2);
    expect(saved?.items[0]?.customNote).toBe('in blue');
  });

  it('adds up the total over several items', async () => {
    const cheap = await createProduct({ name: 'Keychain', price: 100 });
    const dear = await createProduct({ name: 'Bag', price: 250 });

    const response = await placeOrder({
      customer,
      items: [
        { productId: cheap.id, quantity: 3 },
        { productId: dear.id, quantity: 2 },
      ],
    });

    expect(response.status).toBe(201);
    expect(response.body.total).toBe(800);
  });

  it('ignores any price or name sent by the customer', async () => {
    const product = await createProduct({ name: 'Real name', price: 450 });

    const response = await placeOrder({
      customer,
      items: [{ productId: product.id, quantity: 1, unitPrice: 1, name: 'Hacked' }],
    });

    expect(response.status).toBe(201);
    expect(response.body.total).toBe(450);

    const saved = await Order.findOne({ code: response.body.code });
    expect(saved?.items[0]?.unitPrice).toBe(450);
    expect(saved?.items[0]?.name).toBe('Real name');
  });

  it('keeps the name and price from the moment of ordering', async () => {
    const product = await createProduct({ name: 'Old name', price: 100 });
    const response = await placeOrder(orderFor(product.id));

    await Product.updateOne({ _id: product.id }, { name: 'New name', price: 999 });

    const saved = await Order.findOne({ code: response.body.code });
    expect(saved?.items[0]?.name).toBe('Old name');
    expect(saved?.items[0]?.unitPrice).toBe(100);
  });

  it('gives every order its own code', async () => {
    const product = await createProduct();
    const codes = new Set<string>();

    for (let i = 0; i < 5; i++) {
      const response = await placeOrder(orderFor(product.id));
      codes.add(response.body.code);
    }

    expect(codes.size).toBe(5);
  });

  it('refuses a product that is sold out', async () => {
    const product = await createProduct({ inStock: false });

    const response = await placeOrder(orderFor(product.id));

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('not available');
    expect(await Order.countDocuments()).toBe(0);
  });

  it('refuses a product that does not exist', async () => {
    const response = await placeOrder(orderFor(FAKE_ID));

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('not available');
    expect(await Order.countDocuments()).toBe(0);
  });

  it('refuses a product id that is not shaped like an id', async () => {
    const response = await placeOrder(orderFor('abc'));

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid id' });
  });

  it('refuses the whole order if even one product is unavailable', async () => {
    const good = await createProduct({ name: 'Available' });
    const soldOut = await createProduct({ name: 'Gone', inStock: false });

    const response = await placeOrder({
      customer,
      items: [
        { productId: good.id, quantity: 1 },
        { productId: soldOut.id, quantity: 1 },
      ],
    });

    expect(response.status).toBe(400);
    expect(await Order.countDocuments()).toBe(0);
  });

  it('refuses an item without a product id (custom requests have their own route)', async () => {
    const response = await placeOrder({
      customer,
      items: [{ quantity: 1, customNote: 'something special' }],
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Custom items are not supported yet' });
  });

  it.each(badOrders)('rejects %s and saves nothing', async (_label, body) => {
    const response = await placeOrder(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed');
    expect(await Order.countDocuments()).toBe(0);
  });
});