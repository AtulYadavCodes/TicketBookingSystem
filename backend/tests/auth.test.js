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

  it('rejects registering an email that already exists', async () => {
    const user = {
      name: 'Duplicate Email User',
      email: 'duplicate.email@example.com',
      password: 'secure-password',
    };

    const firstRegistration = await request(app)
      .post('/api/auth/register')
      .send(user);
    const duplicateRegistration = await request(app)
      .post('/api/auth/register')
      .send(user);

    expect(firstRegistration.status).toBe(201);
    expect(duplicateRegistration.status).toBe(409);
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

  it('rejects a login with the wrong password', async () => {
    const user = {
      name: 'Wrong Password User',
      email: 'wrong.password@example.com',
      password: 'correct-password',
    };

    const registration = await request(app)
      .post('/api/auth/register')
      .send(user);
    expect(registration.status).toBe(201);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: 'wrong-password',
      });

    expect(response.status).toBe(401);
  });
});
