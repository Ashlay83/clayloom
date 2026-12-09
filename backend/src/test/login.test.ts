import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../app.js';
import { jwt_secret } from '../config.js';
import { createAdmin, TEST_ADMIN } from './helpers.js';


describe('POST /api/login', () => {
  it('returns a token and the username for the right password', async () => {
    await createAdmin();

    const response = await request(app).post('/api/login').send(TEST_ADMIN);

    expect(response.status).toBe(200);
    expect(response.body.username).toBe(TEST_ADMIN.username);
    expect(typeof response.body.token).toBe('string');
  });

    it('rejects a request with no body', async () => {
    const response = await request(app).post('/api/login');

    expect(response.status).toBe(400);
  });

  it('rejects a missing password', async () => {
    await createAdmin();

    const response = await request(app)
      .post('/api/login')
      .send({ username: TEST_ADMIN.username });

    expect(response.status).toBe(400);
  });

  it('rejects a password that is not text', async () => {
    await createAdmin();

    const response = await request(app)
      .post('/api/login')
      .send({ username: TEST_ADMIN.username, password: 12345 });

    expect(response.status).toBe(400);
  });

  it('rejects empty username and password', async () => {
    const response = await request(app)
      .post('/api/login')
      .send({ username: '', password: '' });

    expect(response.status).toBe(400);
  });

  it('does not let a database operator be sent as the username', async () => {
    await createAdmin();

    const response = await request(app)
      .post('/api/login')
      .send({ username: { $ne: null }, password: TEST_ADMIN.password });

    expect(response.status).toBe(400);
    expect(response.body.token).toBeUndefined();
  });

  it('rejects a wrong password', async () => {
    await createAdmin();

    const response = await request(app)
      .post('/api/login')
      .send({ username: TEST_ADMIN.username, password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'invalid username or password' });
  });

  it('rejects an unknown username with the same message', async () => {
    const response = await request(app)
      .post('/api/login')
      .send({ username: 'nobody', password: 'whatever' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'invalid username or password' });
  });

  it('issues a token signed with our secret that lasts 7 days', async () => {
    await createAdmin();

    const response = await request(app).post('/api/login').send(TEST_ADMIN);
    const payload = jwt.verify(response.body.token, jwt_secret) as {
      id: string;
      iat: number;
      exp: number;
    };

    expect(typeof payload.id).toBe('string');
    expect(payload.exp - payload.iat).toBe(7 * 24 * 60 * 60);
  });
});

// Saves a product straight to the database (faster than going through the API)
// Tiny fake "files": the real signature bytes, then padding
