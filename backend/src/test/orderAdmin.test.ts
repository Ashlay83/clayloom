import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../app.js';
import { Order, OrderStatus } from '../models/order.js';
import { createOrderDoc, loginAsAdmin } from './helpers.js';

const STATUSES = ['new', 'confirmed', 'in_progress', 'ready', 'shipped', 'delivered', 'cancelled'] as const;
type Status = (typeof STATUSES)[number];

// The rules, written out by hand as the specification
const ALLOWED: Record<Status, readonly Status[]> = {
  new: ['confirmed', 'cancelled'],
  confirmed: ['in_progress', 'cancelled'],
  in_progress: ['ready', 'cancelled'],
  ready: ['shipped'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const allMoves: [Status, Status][] = STATUSES.flatMap((from) =>
  STATUSES.map((to): [Status, Status] => [from, to]),
);

const asStatus = (status: string) => status as OrderStatus;

describe('admin order routes', () => {
  let token: string;

  beforeEach(async () => {
    token = await loginAsAdmin();
  });

  const auth = { Authorization: '' };
  const listOrders = (query = '') =>
    request(app).get(`/api/orders${query}`).set('Authorization', `Bearer ${token}`);
  const move = (id: string, status: unknown) =>
    request(app)
      .patch(`/api/orders/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status });

  describe('GET /api/orders', () => {
    it('lists orders newest first', async () => {
      await createOrderDoc({ code: 'CL-OLD01', createdAt: new Date('2026-01-01') });
      await createOrderDoc({ code: 'CL-NEW01', createdAt: new Date('2026-03-01') });
      await createOrderDoc({ code: 'CL-MID01', createdAt: new Date('2026-02-01') });

      const response = await listOrders();

      expect(response.status).toBe(200);
      expect(response.body.map((order: { code: string }) => order.code)).toEqual([
        'CL-NEW01',
        'CL-MID01',
        'CL-OLD01',
      ]);
    });

    it('filters by status', async () => {
      await createOrderDoc({ code: 'CL-AAA01', status: OrderStatus.New });
      await createOrderDoc({ code: 'CL-BBB01', status: OrderStatus.Confirmed });

      const response = await listOrders('?status=confirmed');

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].code).toBe('CL-BBB01');
    });

    it('returns an empty list when no order has that status', async () => {
      await createOrderDoc({ status: OrderStatus.New });

      const response = await listOrders('?status=cancelled');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('rejects a status filter that does not exist', async () => {
      const response = await listOrders('?status=banana');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid status filter' });
    });

    it('gives the admin the full details, with id instead of _id', async () => {
      await createOrderDoc({ notes: 'Please wrap as a gift' });

      const response = await listOrders();
      const [order] = response.body;

      expect(typeof order.id).toBe('string');
      expect(order).not.toHaveProperty('_id');
      expect(order).not.toHaveProperty('__v');
      expect(order.customer.phone).toBe('9876543210');
      expect(order.notes).toBe('Please wrap as a gift');
    });
  });

  describe('PATCH /api/orders/:id/status', () => {
    it.each(allMoves)('moving an order from %s to %s', async (from, to) => {
      const order = await createOrderDoc({ status: asStatus(from) });
      const allowed = ALLOWED[from].includes(to);

      const response = await move(order.id, to);

      expect(response.status).toBe(allowed ? 200 : 400);
      const saved = await Order.findById(order.id);
      expect(saved?.status).toBe(allowed ? to : from);
    });

    it('walks an order all the way from new to delivered', async () => {
      const order = await createOrderDoc();

      for (const next of ['confirmed', 'in_progress', 'ready', 'shipped', 'delivered']) {
        const response = await move(order.id, next);
        expect(response.status).toBe(200);
        expect(response.body.status).toBe(next);
      }
    });

    it('refuses to confirm an order that still has an unpriced item', async () => {
      const order = await createOrderDoc({ items: [{ name: 'Custom hamper', quantity: 1 }] });

      const response = await move(order.id, 'confirmed');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Set a price before confirming this order' });
      expect((await Order.findById(order.id))?.status).toBe('new');
    });

    it('still lets an unpriced order be cancelled', async () => {
      const order = await createOrderDoc({ items: [{ name: 'Custom hamper', quantity: 1 }] });

      const response = await move(order.id, 'cancelled');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('cancelled');
    });

    it('returns 404 for an order that does not exist', async () => {
      const response = await move(new mongoose.Types.ObjectId().toString(), 'confirmed');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Order not found' });
    });

    it('returns 400 for an id that is not shaped like an id', async () => {
      const response = await move('abc', 'confirmed');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid id' });
    });

    it('rejects a status that does not exist', async () => {
      const order = await createOrderDoc();

      const response = await move(order.id, 'banana');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation failed');
    });

    it('rejects a request with no status', async () => {
      const order = await createOrderDoc();

      const response = await request(app)
        .patch(`/api/orders/${order.id}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation failed');
    });
  });
});