import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import { Order } from '../models/order.js';

describe('test database setup', () => {
  it('is connected to a test database, not the real one', () => {
    expect(mongoose.connection.name.endsWith('_test')).toBe(true);
  });

  it('can save data', async () => {
    await Order.create({
      code: 'CL-TEST1',
      customer: { name: 'Test Person', phone: '9876543210', address: '12 Fake Street, Kochi' },
      items: [{ name: 'Test item', unitPrice: 100, quantity: 1 }],
    });

    expect(await Order.countDocuments()).toBe(1);
  });

  it('starts empty again, so data from the previous test is gone', async () => {
    expect(await Order.countDocuments()).toBe(0);
  });
});