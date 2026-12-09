import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../app.js';
import { Order } from '../models/order.js';
import { createOrderDoc, createProduct, loginAsAdmin } from './helpers.js';

const customer = { name: 'Test Person', phone: '9876543210', address: '12 Fake Street, Kochi' };

const photo = (name: string) => ({
  url: `https://res.cloudinary.com/test-cloud/image/upload/v1/clayloom/custom-requests/${name}.jpg`,
  publicId: `clayloom/custom-requests/${name}`,
});

const base = {
  customer,
  category: 'hamper',
  description: 'A birthday hamper with a small amigurumi and two keychains',
  budget: 1500,
};

const sendRequest = (body: unknown) =>
  request(app).post('/api/orders/custom').send(body as object);

const badRequests: [string, Record<string, unknown>][] = [
  ['no category', { ...base, category: undefined }],
  ['an unknown category', { ...base, category: 'toy' }],
  ['"other" without saying what it is', { ...base, category: 'other' }],
  ['an "other" kind of one letter', { ...base, category: 'other', otherType: 'a' }],
  ['an "other" kind that is too long', { ...base, category: 'other', otherType: 'x'.repeat(61) }],
  ['a description that is too short', { ...base, description: 'hi' }],
  ['a description that is too long', { ...base, description: 'x'.repeat(1001) }],
  ['no budget', { ...base, budget: undefined }],
  ['a budget of 0', { ...base, budget: 0 }],
  ['a budget above 10 lakh', { ...base, budget: 1_000_001 }],
  ['a budget with decimals', { ...base, budget: 99.5 }],
  ['a budget sent as text', { ...base, budget: '1500' }],
  ['four photos', { ...base, referencePhotos: [photo('a'), photo('b'), photo('c'), photo('d')] }],
  [
    'a photo from another Cloudinary account',
    {
      ...base,
      referencePhotos: [
        {
          url: 'https://res.cloudinary.com/someone-else/image/upload/v1/clayloom/custom-requests/x.jpg',
          publicId: 'clayloom/custom-requests/x',
        },
      ],
    },
  ],
  [
    'a photo outside the custom-requests folder',
    {
      ...base,
      referencePhotos: [
        {
          url: 'https://res.cloudinary.com/test-cloud/image/upload/v1/clayloom/products/x.jpg',
          publicId: 'clayloom/products/x',
        },
      ],
    },
  ],
  [
    'a photo whose url does not match its publicId',
    { ...base, referencePhotos: [{ url: photo('real').url, publicId: 'clayloom/custom-requests/other' }] },
  ],
  ['a bad phone number', { ...base, customer: { ...customer, phone: '123' } }],
  ['no customer details', { ...base, customer: undefined }],
];

describe('POST /api/orders/custom', () => {
  it('creates a request with no price and returns only the code', async () => {
    const response = await sendRequest(base);

    expect(response.status).toBe(201);
    expect(Object.keys(response.body)).toEqual(['code']);
    expect(response.body.code).toMatch(/^CL-[A-Z2-9]{5}$/);

    const saved = await Order.findOne({ code: response.body.code });
    expect(saved?.status).toBe('new');
    expect(saved?.items).toHaveLength(1);
    expect(saved?.items[0]?.productId).toBeUndefined();
    expect(saved?.items[0]?.unitPrice).toBeUndefined();
    expect(saved?.items[0]?.quantity).toBe(1);
    expect(saved?.items[0]?.customNote).toBe(base.description);
    expect(saved?.items[0]?.budget).toBe(1500);
  });

  it.each([
    ['hamper', 'Custom hamper'],
    ['keychain', 'Custom keychain'],
    ['crochet', 'Custom crochet piece'],
  ])('names a %s request "%s"', async (category, expectedName) => {
    const response = await sendRequest({ ...base, category });

    expect(response.status).toBe(201);
    const saved = await Order.findOne({ code: response.body.code });
    expect(saved?.items[0]?.name).toBe(expectedName);
    expect(saved?.items[0]?.customCategory).toBe(category);
  });

  it('uses what the customer typed for an "other" request', async () => {
    const response = await sendRequest({ ...base, category: 'other', otherType: 'flowers' });

    expect(response.status).toBe(201);
    const saved = await Order.findOne({ code: response.body.code });
    expect(saved?.items[0]?.name).toBe('Custom flowers');
    expect(saved?.items[0]?.customCategory).toBe('other');
    expect(saved?.items[0]?.otherType).toBe('flowers');
  });

  it('does not keep the "other" text for the other categories', async () => {
    const response = await sendRequest({ ...base, category: 'keychain', otherType: 'flowers' });

    expect(response.status).toBe(201);
    const saved = await Order.findOne({ code: response.body.code });
    expect(saved?.items[0]?.name).toBe('Custom keychain');
    expect(saved?.items[0]?.otherType).toBeUndefined();
  });

  it('stores up to three reference photos', async () => {
    const response = await sendRequest({
      ...base,
      referencePhotos: [photo('a'), photo('b'), photo('c')],
    });

    expect(response.status).toBe(201);
    const saved = await Order.findOne({ code: response.body.code });
    expect(saved?.items[0]?.referencePhotos?.map((p) => p.publicId)).toEqual([
      'clayloom/custom-requests/a',
      'clayloom/custom-requests/b',
      'clayloom/custom-requests/c',
    ]);
  });

  it('explains what is missing when "other" has no kind', async () => {
    const response = await sendRequest({ ...base, category: 'other' });

    expect(response.status).toBe(400);
    expect(response.body.details).toContain('Tell us what kind of item you want');
  });

  it('is always its own order: normal products sent along are ignored', async () => {
    const product = await createProduct({ name: 'Shop bag', price: 450 });

    const response = await sendRequest({
      ...base,
      items: [{ productId: product.id, quantity: 2 }],
    });

    expect(response.status).toBe(201);
    const saved = await Order.findOne({ code: response.body.code });
    expect(saved?.items).toHaveLength(1);
    expect(saved?.items[0]?.name).toBe('Custom hamper');
  });

  it('ignores a price sent by the customer', async () => {
    const response = await sendRequest({ ...base, unitPrice: 1, price: 1 });

    expect(response.status).toBe(201);
    const saved = await Order.findOne({ code: response.body.code });
    expect(saved?.items[0]?.unitPrice).toBeUndefined();
  });

  it.each(badRequests)('rejects %s and saves nothing', async (_label, body) => {
    const response = await sendRequest(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed');
    expect(await Order.countDocuments()).toBe(0);
  });
});

describe('PATCH /api/orders/:id/price', () => {
  let token: string;

  beforeEach(async () => {
    token = await loginAsAdmin();
  });

  const setPrice = (id: string, price: unknown) =>
    request(app)
      .patch(`/api/orders/${id}/price`)
      .set('Authorization', `Bearer ${token}`)
      .send({ price });

  const confirm = (id: string) =>
    request(app)
      .patch(`/api/orders/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'confirmed' });

  const newRequest = () =>
    createOrderDoc({ items: [{ name: 'Custom hamper', quantity: 1, budget: 1500 }] });

  it('sets the price of a custom request', async () => {
    const order = await newRequest();

    const response = await setPrice(order.id, 1200);

    expect(response.status).toBe(200);
    expect(response.body.items[0].unitPrice).toBe(1200);
    expect((await Order.findById(order.id))?.items[0]?.unitPrice).toBe(1200);
  });

  it('lets the price be changed while the request is still new', async () => {
    const order = await newRequest();

    await setPrice(order.id, 1200);
    const response = await setPrice(order.id, 1300);

    expect(response.status).toBe(200);
    expect((await Order.findById(order.id))?.items[0]?.unitPrice).toBe(1300);
  });

  it('only allows confirming after the price is set', async () => {
    const order = await newRequest();

    const before = await confirm(order.id);
    expect(before.status).toBe(400);

    await setPrice(order.id, 1200);
    const after = await confirm(order.id);
    expect(after.status).toBe(200);
    expect(after.body.status).toBe('confirmed');
  });

  it('locks the price once the order is confirmed', async () => {
    const order = await newRequest();
    await setPrice(order.id, 1200);
    await confirm(order.id);

    const response = await setPrice(order.id, 900);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'The price can only be changed while the request is new' });
    expect((await Order.findById(order.id))?.items[0]?.unitPrice).toBe(1200);
  });

  it('refuses to change the price of a normal order', async () => {
    const product = await createProduct();
    const order = await createOrderDoc({
      items: [{ productId: product._id, name: 'Bag', unitPrice: 450, quantity: 1 }],
    });

    const response = await setPrice(order.id, 10);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Only custom requests can be priced' });
    expect((await Order.findById(order.id))?.items[0]?.unitPrice).toBe(450);
  });

  it('returns 404 for an order that does not exist', async () => {
    const response = await setPrice(new mongoose.Types.ObjectId().toString(), 1200);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Order not found' });
  });

  it('returns 400 for an id that is not shaped like an id', async () => {
    const response = await setPrice('abc', 1200);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid id' });
  });

  it.each([
    ['a price of 0', 0],
    ['a negative price', -5],
    ['a price with decimals', 10.5],
    ['a price sent as text', '1200'],
    ['a price above 10 lakh', 1_000_001],
    ['no price', undefined],
  ])('rejects %s and leaves the order unpriced', async (_label, price) => {
    const order = await newRequest();

    const response = await setPrice(order.id, price);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed');
    expect((await Order.findById(order.id))?.items[0]?.unitPrice).toBeUndefined();
  });
});