import { describe, expect, it } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';

describe('POST /api/auth/register', () => {
  it('registers a user without returning their password', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test.user@example.com',
        password: 'secure-password',
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      id: expect.anything(),
      name: 'Test User',
      email: 'test.user@example.com',
      role: 'user',
    });
    expect(response.body.data).not.toHaveProperty('password');
  });
});

describe('POST /api/auth/login', () => {
  it('returns a JWT for valid credentials', async () => {
    const credentials = {
      name: 'Login Test User',
      email: 'login.test@example.com',
      password: 'secure-password',
    };

    const registration = await request(app)
      .post('/api/auth/register')
      .send(credentials);

    expect(registration.status).toBe(201);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: credentials.email,
        password: credentials.password,
      });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({ token: expect.any(String) }),
    );
  });
});
