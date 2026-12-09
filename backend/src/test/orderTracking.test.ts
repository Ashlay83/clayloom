import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { OrderStatus } from '../models/order.js';
import { Product } from '../models/product.js';
import { createOrderDoc, createProduct } from './helpers.js';

const track = (code: string, phone?: string) =>
  request(app)
    .get(`/api/orders/track/${code}`)
    .query(phone === undefined ? {} : { phone });

describe('GET /api/orders/track/:code', () => {
  it('shows the order to someone with the right code and phone', async () => {
    const product = await createProduct({ name: 'Pink bag', price: 450 });
    await createOrderDoc({
      code: 'CL-TRACK1',
      status: OrderStatus.Confirmed,
      items: [{ productId: product._id, name: 'Pink bag', unitPrice: 450, quantity: 2 }],
    });

    const response = await track('CL-TRACK1', '9876543210');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      code: 'CL-TRACK1',
      status: 'confirmed',
      paid: false,
      items: [{ name: 'Pink bag', quantity: 2, unitPrice: 450, customNote: null, isCustom: false }],
      total: 900,
      createdAt: expect.any(String),
    });
  });

  it('accepts a lowercase code and a phone with spaces around it', async () => {
    await createOrderDoc({ code: 'CL-TRACK2' });

    const response = await track('cl-track2', ' 9876543210 ');

    expect(response.status).toBe(200);
    expect(response.body.code).toBe('CL-TRACK2');
  });

  it('gives the same 404 for a wrong phone, a wrong code and a missing phone', async () => {
    await createOrderDoc({ code: 'CL-TRACK3' });

    const wrongPhone = await track('CL-TRACK3', '9000000000');
    const wrongCode = await track('CL-NOPE99', '9876543210');
    const noPhone = await track('CL-TRACK3');

    for (const response of [wrongPhone, wrongCode, noPhone]) {
      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Order not found' });
    }
  });

  it('does not reveal the customer details or internal fields', async () => {
    const product = await createProduct();
    await createOrderDoc({
      code: 'CL-TRACK4',
      notes: 'Private note',
      items: [{ productId: product._id, name: 'Item', unitPrice: 100, quantity: 1 }],
    });

    const response = await track('CL-TRACK4', '9876543210');

    expect(response.body).not.toHaveProperty('customer');
    expect(response.body).not.toHaveProperty('notes');
    expect(response.body).not.toHaveProperty('id');
    expect(response.body.items[0]).not.toHaveProperty('productId');
  });

  it('still tracks an order after its product has been deleted', async () => {
    const product = await createProduct({ name: 'Short-lived bag', price: 300 });
    const placed = await request(app)
      .post('/api/orders')
      .send({
        customer: { name: 'Test Person', phone: '9876543210', address: '12 Fake Street, Kochi' },
        items: [{ productId: product.id, quantity: 1 }],
      });

    await Product.findByIdAndDelete(product.id);

    const response = await track(placed.body.code, '9876543210');

    expect(response.status).toBe(200);
    expect(response.body.items[0].name).toBe('Short-lived bag');
    expect(response.body.total).toBe(300);
  });

  it('shows "to be quoted" for a custom request that has no price yet', async () => {
    await createOrderDoc({
      code: 'CL-TRACK5',
      items: [
        {
          name: 'Custom hamper',
          quantity: 1,
          customNote: 'A birthday hamper',
          budget: 1500,
          referencePhotos: [
            {
              url: 'https://res.cloudinary.com/test-cloud/image/upload/v1/clayloom/custom-requests/x.jpg',
              publicId: 'clayloom/custom-requests/x',
            },
          ],
        },
      ],
    });

    const response = await track('CL-TRACK5', '9876543210');
    const [item] = response.body.items;

    expect(response.status).toBe(200);
    expect(item.unitPrice).toBeNull();
    expect(item.isCustom).toBe(true);
    expect(response.body.total).toBeNull();
    expect(item).not.toHaveProperty('budget');
    expect(item).not.toHaveProperty('referencePhotos');
  });

  it('shows the total once a custom request has been priced', async () => {
    await createOrderDoc({
      code: 'CL-TRACK6',
      items: [{ name: 'Custom hamper', quantity: 1, unitPrice: 1200 }],
    });

    const response = await track('CL-TRACK6', '9876543210');

    expect(response.body.items[0].unitPrice).toBe(1200);
    expect(response.body.items[0].isCustom).toBe(true);
    expect(response.body.total).toBe(1200);
  });
});