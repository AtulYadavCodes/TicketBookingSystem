import { afterAll, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import db from '../src/db/connection.js';

describe('GET /health', () => {
  afterAll(() => {
    db.close();
  });

  it('returns a successful health response', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      statusCode: 200,
      data: { status: 'ok' },
      message: 'Health check successful',
      success: true,
    });
  });
});
