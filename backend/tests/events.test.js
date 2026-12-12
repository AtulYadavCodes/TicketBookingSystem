import { afterAll, expect, it } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import db from '../src/db/connection.js';

afterAll(() => {
  db.close();
});

const createToken = (role, email) => {
  process.env.JWT_SECRET = 'events-test-secret';
  const user = db
    .prepare(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
    )
    .run('Events Test User', email, 'unused-test-password', role);

  return jwt.sign(
    { id: user.lastInsertRowid, role },
    process.env.JWT_SECRET,
  );
};

const createEventData = (code, category = 'concert') => ({
  code,
  name: `Event ${code}`,
  venue: 'Test Venue',
  category,
  dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 49.99,
  seatsAvailable: 100,
});

const insertEvent = (event) => {
  db.prepare(
    `INSERT INTO events
      (code, name, venue, category, dateTime, ticketPrice, seatsAvailable)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    event.code,
    event.name,
    event.venue,
    event.category,
    event.dateTime,
    event.ticketPrice,
    event.seatsAvailable,
  );
};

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

it('returns the event list to a logged-in user', async () => {
  const token = createToken('user', 'events.list@example.com');
  const event = createEventData('EVT-LIST-001');
  insertEvent(event);

  const response = await request(app)
    .get('/api/events')
    .set('Authorization', `Bearer ${token}`);

  expect(response.status).toBe(200);
  expect(response.body.data).toEqual(
    expect.arrayContaining([expect.objectContaining({ code: event.code })]),
  );
});

it('returns only events matching the category filter', async () => {
  const token = createToken('user', 'events.search@example.com');
  const matchingEvent = createEventData('EVT-SEARCH-001', 'conference');
  const otherEvent = createEventData('EVT-SEARCH-002', 'sports');
  insertEvent(matchingEvent);
  insertEvent(otherEvent);

  const response = await request(app)
    .get('/api/events/search')
    .query({ category: 'conference' })
    .set('Authorization', `Bearer ${token}`);

  expect(response.status).toBe(200);
  expect(response.body.data).toEqual([
    expect.objectContaining({
      code: matchingEvent.code,
      category: 'conference',
    }),
  ]);
});

it('rejects event creation without a token', async () => {
  const response = await request(app)
    .post('/api/events')
    .send(createEventData('EVT-NO-TOKEN-001'));

  expect(response.status).toBe(401);
});

it('rejects event creation from a normal user', async () => {
  const token = createToken('user', 'events.normal@example.com');

  const response = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(createEventData('EVT-NORMAL-USER-001'));

  expect(response.status).toBe(403);
});

it('rejects a duplicate event code with conflict', async () => {
  const token = createToken('admin', 'events.duplicate@example.com');
  const event = createEventData('EVT-DUPLICATE-001');

  const firstResponse = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(event);
  const duplicateResponse = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(event);

  expect(firstResponse.status).toBe(201);
  expect(duplicateResponse.status).toBe(409);
});

it('allows an admin to update an event name', async () => {
  const token = createToken('admin', 'events.update@example.com');
  const event = createEventData('EVT-UPDATE-001');
  const createdEvent = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(event);

  const response = await request(app)
    .put(`/api/events/${createdEvent.body.data.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ ...event, name: 'Updated Event Name' });

  expect(response.status).toBe(200);
  expect(response.body.data).toMatchObject({
    id: createdEvent.body.data.id,
    name: 'Updated Event Name',
  });
});

it('rejects updating an event to another event code', async () => {
  const token = createToken('admin', 'events.update-duplicate@example.com');
  const eventToUpdate = createEventData('EVT-UPDATE-DUP-001');
  const existingEvent = createEventData('EVT-UPDATE-DUP-002');
  const createdEvent = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(eventToUpdate);
  await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(existingEvent);

  const response = await request(app)
    .put(`/api/events/${createdEvent.body.data.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ ...eventToUpdate, code: existingEvent.code });

  expect(response.status).toBe(409);
});

it('allows an admin to delete an event', async () => {
  const token = createToken('admin', 'events.delete@example.com');
  const event = createEventData('EVT-DELETE-001');
  const createdEvent = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(event);

  const deleteResponse = await request(app)
    .delete(`/api/events/${createdEvent.body.data.id}`)
    .set('Authorization', `Bearer ${token}`);
  const listResponse = await request(app)
    .get('/api/events')
    .set('Authorization', `Bearer ${token}`);

  expect(deleteResponse.status).toBe(200);
  expect(listResponse.body.data).not.toEqual(
    expect.arrayContaining([expect.objectContaining({ code: event.code })]),
  );
});

it('allows an admin to add seats to an event', async () => {
  const token = createToken('admin', 'events.add-seats@example.com');
  const event = createEventData('EVT-ADD-SEATS-001');
  const createdEvent = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(event);

  const response = await request(app)
    .post(`/api/events/${createdEvent.body.data.id}/add-seats`)
    .set('Authorization', `Bearer ${token}`)
    .send({ seats: 50 });

  expect(response.status).toBe(200);
  expect(response.body.data.seatsAvailable).toBe(event.seatsAvailable + 50);
});

it('rejects adding seats from a normal user', async () => {
  const adminToken = createToken('admin', 'events.add-seats-user-admin@example.com');
  const userToken = createToken('user', 'events.add-seats-user@example.com');
  const event = createEventData('EVT-ADD-SEATS-USER-001');
  const createdEvent = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(event);

  const response = await request(app)
    .post(`/api/events/${createdEvent.body.data.id}/add-seats`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ seats: 50 });

  expect(response.status).toBe(403);
});
