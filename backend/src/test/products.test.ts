import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../app.js';
import { Product } from '../models/product.js';
import { createProduct, loginAsAdmin } from './helpers.js';

describe('GET /api/products', () => {
  it('returns an empty list when there are no products', async () => {
    const response = await request(app).get('/api/products');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('returns every product, with id instead of _id and no __v', async () => {
    await createProduct({ name: 'Red keychain' });
    await createProduct({ name: 'Blue bag', category: 'crochet' });

    const response = await request(app).get('/api/products');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);

    const [first] = response.body;
    expect(typeof first.id).toBe('string');
    expect(first).not.toHaveProperty('_id');
    expect(first).not.toHaveProperty('__v');
  });

  it('keeps sold-out products in the list', async () => {
    await createProduct({ name: 'Sold out bear', inStock: false });

    const response = await request(app).get('/api/products');

    expect(response.body).toHaveLength(1);
    expect(response.body[0].inStock).toBe(false);
  });
});

describe('GET /api/products/:id', () => {
  it('returns one product', async () => {
    const product = await createProduct({ name: 'Green coaster', price: 99 });

    const response = await request(app).get(`/api/products/${product.id}`);

    expect(response.status).toBe(200);
    expect(response.body.name).toBe('Green coaster');
    expect(response.body.price).toBe(99);
  });

  it('fills in the defaults for description, category and stock', async () => {
    const product = await createProduct({ name: 'Plain thing', price: 50 });

    const response = await request(app).get(`/api/products/${product.id}`);

    expect(response.body.description).toBe('Made with Love');
    expect(response.body.category).toBe('other');
    expect(response.body.inStock).toBe(true);
  });

  it('returns 404 for an id that does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const response = await request(app).get(`/api/products/${missingId}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Error Product Not Found' });
  });

  it('returns 400 for an id that is not even shaped like an id', async () => {
    const response = await request(app).get('/api/products/abc');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid id' });
  });
});

// Matches the rules in schemas/product.ts. "test-cloud" is the cloud name set in src/test/setup.ts
const GOOD_IMAGE = {
  url: 'https://res.cloudinary.com/test-cloud/image/upload/v1/clayloom/products/abc123.jpg',
  publicId: 'clayloom/products/abc123',
};

const badProducts: [string, Record<string, unknown>][] = [
  ['a missing name', { price: 100 }],
  ['a one-letter name', { name: 'a', price: 100 }],
  ['a negative price', { name: 'Bag', price: -5 }],
  ['a price with decimals', { name: 'Bag', price: 99.5 }],
  ['a price sent as text', { name: 'Bag', price: '100' }],
  ['an unknown category', { name: 'Bag', price: 100, category: 'toy' }],
  [
    'an image from another Cloudinary account',
    {
      name: 'Bag',
      price: 100,
      image: {
        url: 'https://res.cloudinary.com/someone-else/image/upload/v1/clayloom/products/x.jpg',
        publicId: 'clayloom/products/x',
      },
    },
  ],
  [
    'an image outside our folder',
    {
      name: 'Bag',
      price: 100,
      image: { url: GOOD_IMAGE.url, publicId: 'other-folder/abc123' },
    },
  ],
];

describe('POST /api/products', () => {
  let token: string;

  beforeEach(async () => {
    token = await loginAsAdmin();
  });

  const post = (body: unknown) =>
    request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send(body as object);

  it('creates a product from just a name and a price, and fills in the defaults', async () => {
    const response = await post({ name: 'Pink bag', price: 450 });

    expect(response.status).toBe(201);
    expect(response.body.name).toBe('Pink bag');
    expect(response.body.price).toBe(450);
    expect(response.body.description).toBe('Made with Love');
    expect(response.body.category).toBe('other');
    expect(response.body.inStock).toBe(true);

    const saved = await Product.findById(response.body.id);
    expect(saved?.name).toBe('Pink bag');
  });

  it('creates a product with every field, including an image from our own uploads', async () => {
    const response = await post({
      name: 'Bear keychain',
      price: 199,
      description: 'A small crochet bear',
      category: 'keychain',
      inStock: false,
      image: GOOD_IMAGE,
    });

    expect(response.status).toBe(201);
    expect(response.body.category).toBe('keychain');
    expect(response.body.inStock).toBe(false);
    expect(response.body.image).toEqual(GOOD_IMAGE);
  });

  it('trims spaces around the name', async () => {
    const response = await post({ name: '   Pink bag   ', price: 450 });

    expect(response.status).toBe(201);
    expect(response.body.name).toBe('Pink bag');
  });

  it('ignores fields it does not know, so an id cannot be chosen by the client', async () => {
    const wantedId = new mongoose.Types.ObjectId().toString();

    const response = await post({ name: 'Sneaky', price: 100, _id: wantedId });

    expect(response.status).toBe(201);
    expect(response.body.id).not.toBe(wantedId);
  });

  it.each(badProducts)('rejects %s and saves nothing', async (_label, body) => {
    const response = await post(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed');
    expect(await Product.countDocuments()).toBe(0);
  });

  it('explains why an image from another account is refused', async () => {
    const response = await post(badProducts[6]![1]);

    expect(response.body.details).toContain("Image must come from this shop's own uploads");
  });
});

const badUpdates: [string, Record<string, unknown>][] = [
  ['a negative price', { price: -1 }],
  ['a price with decimals', { price: 10.5 }],
  ['an unknown category', { category: 'toy' }],
  ['a one-letter name', { name: 'a' }],
];

describe('PATCH /api/products/:id', () => {
  let token: string;

  beforeEach(async () => {
    token = await loginAsAdmin();
  });

  const patch = (id: string, body: unknown) =>
    request(app)
      .patch(`/api/products/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body as object);

  it('changes only the fields that were sent', async () => {
    const product = await createProduct({ name: 'Old name', price: 100, category: 'crochet' });

    const response = await patch(product.id, { price: 120 });

    expect(response.status).toBe(200);
    expect(response.body.price).toBe(120);
    expect(response.body.name).toBe('Old name');
    expect(response.body.category).toBe('crochet');

    const saved = await Product.findById(product.id);
    expect(saved?.price).toBe(120);
    expect(saved?.name).toBe('Old name');
  });

  it('can mark a product as sold out and back in stock', async () => {
    const product = await createProduct({ inStock: true });

    const soldOut = await patch(product.id, { inStock: false });
    expect(soldOut.status).toBe(200);
    expect(soldOut.body.inStock).toBe(false);

    const backIn = await patch(product.id, { inStock: true });
    expect(backIn.body.inStock).toBe(true);
  });

  it('rejects an update with nothing in it', async () => {
    const product = await createProduct();

    const response = await patch(product.id, {});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed');
  });

  it.each(badUpdates)('rejects %s and leaves the product unchanged', async (_label, body) => {
    const product = await createProduct({ name: 'Original', price: 100 });

    const response = await patch(product.id, body);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed');

    const saved = await Product.findById(product.id);
    expect(saved?.name).toBe('Original');
    expect(saved?.price).toBe(100);
  });

  it('returns 404 for a product that does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const response = await patch(missingId, { price: 10 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Error Product Not Found' });
  });

  it('returns 400 for an id that is not shaped like an id', async () => {
    const response = await patch('abc', { price: 10 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid id' });
  });
});