import { afterAll, expect, it } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import db from '../src/db/connection.js';

afterAll(() => {
  db.close();
});

it('allows an admin to create an event', async () => {
  process.env.JWT_SECRET = 'events-test-secret';
  const admin = db
    .prepare(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
    )
    .run('Events Admin', 'events.admin@example.com', 'unused-test-password', 'admin');
  const token = jwt.sign(
    { id: admin.lastInsertRowid, role: 'admin' },
    process.env.JWT_SECRET,
  );
  const eventData = {
    code: 'EVT-001',
    name: 'Test Concert',
    venue: 'Test Arena',
    category: 'concert',
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 49.99,
    seatsAvailable: 100,
  };

  const response = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(eventData);

  expect(response.status).toBe(201);
  expect(response.body.data).toMatchObject(eventData);
});
