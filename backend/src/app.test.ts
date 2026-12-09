import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from './app.js';

describe('basic app behaviour', () => {
  it('GET /api/health says the server is ok', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('unknown routes return 404 JSON', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Unknown endpoint' });
  });
});