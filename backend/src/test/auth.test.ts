import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../app.js';
import { jwt_secret } from '../config.js';
import { loginAsAdmin } from './helpers.js';

const FAKE_ID = '64b7f0f0f0f0f0f0f0f0f0f0'; // a valid-looking id that doesn't exist

// Every route that is meant for the admin only
const protectedRoutes = [
  ['get', '/api/orders'],
  ['patch', `/api/orders/${FAKE_ID}/status`],
  ['patch', `/api/orders/${FAKE_ID}/price`],
  ['post', '/api/products'],
  ['patch', `/api/products/${FAKE_ID}`],
  ['delete', `/api/products/${FAKE_ID}`],
  ['post', '/api/upload'],
] as const;

describe('admin routes need a valid login', () => {
  it.each(protectedRoutes)('%s %s refuses a visitor with no token', async (method, path) => {
    const response = await request(app)[method](path);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Login required' });
  });

  it('refuses a header that is not a Bearer token', async () => {
    const response = await request(app).get('/api/orders').set('Authorization', 'Basic abc123');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Login required' });
  });

  it('refuses a garbage token', async () => {
    const response = await request(app)
      .get('/api/orders')
      .set('Authorization', 'Bearer not-a-real-token');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid or expired token' });
  });

  it('refuses a token signed with a different secret', async () => {
    const forged = jwt.sign({ id: 'abc' }, 'some-other-secret');

    const response = await request(app).get('/api/orders').set('Authorization', `Bearer ${forged}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid or expired token' });
  });

  it('refuses an expired token', async () => {
    const expired = jwt.sign({ id: 'abc' }, jwt_secret, { expiresIn: -10 });

    const response = await request(app).get('/api/orders').set('Authorization', `Bearer ${expired}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid or expired token' });
  });

  it('refuses a genuine token that has no user id inside', async () => {
    const noId = jwt.sign({ something: 'else' }, jwt_secret);

    const response = await request(app).get('/api/orders').set('Authorization', `Bearer ${noId}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid token' });
  });

  it('lets in a valid admin token', async () => {
    const token = await loginAsAdmin();

    const response = await request(app).get('/api/orders').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });
});