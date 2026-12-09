import bcrypt from 'bcrypt';
import request from 'supertest';
import { app } from '../app.js';
import { User } from '../models/user.js';
import { Product, type IProduct } from '../models/product.js';
import { Order, type IOrder } from '../models/order.js';

export const TEST_ADMIN = { username: 'testadmin', password: 'correct-horse-battery' };

export async function createAdmin(username = TEST_ADMIN.username, password = TEST_ADMIN.password) {
  const passwordHash = await bcrypt.hash(password, 4); // lowest cost, so tests stay fast
  return User.create({ username, passwordHash });
}

// Creates the test admin, logs in through the real route, and returns the token
export async function loginAsAdmin(): Promise<string> {
  await createAdmin();
  const response = await request(app).post('/api/login').send(TEST_ADMIN);

  if (response.status !== 200) {
    throw new Error(`Test admin login failed with status ${response.status}`);
  }
  return response.body.token as string;
}

export async function createProduct(overrides: Partial<IProduct> = {}) {
  return Product.create({ name: 'Test keychain', price: 150, ...overrides });
}

let orderCounter = 0;

// Saves an order straight to the database. Pass overrides for whatever the test cares about.
export async function createOrderDoc(overrides: Partial<IOrder> = {}) {
  orderCounter += 1;
  return Order.create({
    code: `CL-T${String(orderCounter).padStart(4, '0')}`,
    customer: { name: 'Test Person', phone: '9876543210', address: '12 Fake Street, Kochi' },
    items: [{ name: 'Test item', unitPrice: 100, quantity: 1 }],
    ...overrides,
  });
}

export const JPEG_BYTES = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
export const PNG_BYTES = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(64),
]);
export const WEBP_BYTES = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.alloc(4),
  Buffer.from('WEBP'),
  Buffer.alloc(64),
]);
export const GIF_BYTES = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(64)]);
export const TEXT_BYTES = Buffer.from('this is definitely not an image');