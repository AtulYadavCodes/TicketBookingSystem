import { afterAll, expect, it } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import db from '../src/db/connection.js';

afterAll(() => {
  db.close();
});

const createUser = (email) => {
  process.env.JWT_SECRET = 'bookings-test-secret';
  const result = db
    .prepare(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
    )
    .run('Booking Test User', email, 'unused-test-password', 'user');

  return {
    id: result.lastInsertRowid,
    token: jwt.sign(
      { id: result.lastInsertRowid, role: 'user' },
      process.env.JWT_SECRET,
    ),
  };
};

const createEvent = ({
  code,
  seatsAvailable = 10,
  dateTime = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
}) => {
  const result = db
    .prepare(
      `INSERT INTO events
        (code, name, venue, category, dateTime, ticketPrice, seatsAvailable)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(code, `Event ${code}`, 'Test Venue', 'concert', dateTime, 25, seatsAvailable);

  return { id: result.lastInsertRowid, seatsAvailable };
};

it('books two tickets and decreases the event seats', async () => {
  const user = createUser('bookings.create@example.com');
  const event = createEvent({ code: 'BOOK-CREATE-001' });

  const response = await request(app)
    .post(`/api/events/${event.id}/book`)
    .set('Authorization', `Bearer ${user.token}`)
    .send({ tickets: 2 });

  const updatedEvent = db
    .prepare('SELECT seatsAvailable FROM events WHERE id = ?')
    .get(event.id);

  expect(response.status).toBe(201);
  expect(updatedEvent.seatsAvailable).toBe(event.seatsAvailable - 2);
});

it('returns 404 when booking a non-existent event', async () => {
  const user = createUser('bookings.missing-event@example.com');

  const response = await request(app)
    .post('/api/events/999999/book')
    .set('Authorization', `Bearer ${user.token}`)
    .send({ tickets: 1 });

  expect(response.status).toBe(404);
});

it('rejects booking more tickets than available without changing seats', async () => {
  const user = createUser('bookings.overbook@example.com');
  const event = createEvent({
    code: 'BOOK-OVERBOOK-001',
    seatsAvailable: 1,
  });

  const response = await request(app)
    .post(`/api/events/${event.id}/book`)
    .set('Authorization', `Bearer ${user.token}`)
    .send({ tickets: 2 });
  const unchangedEvent = db
    .prepare('SELECT seatsAvailable FROM events WHERE id = ?')
    .get(event.id);

  expect(response.status).toBe(400);
  expect(unchangedEvent.seatsAvailable).toBe(1);
});

it.each([
  ['zero', 0],
  ['negative', -1],
  ['fractional', 1.5],
])('rejects %s ticket counts with 400', async (caseName, tickets) => {
  const user = createUser(`bookings.invalid-${caseName}@example.com`);
  const event = createEvent({ code: `BOOK-INVALID-${caseName}` });

  const response = await request(app)
    .post(`/api/events/${event.id}/book`)
    .set('Authorization', `Bearer ${user.token}`)
    .send({ tickets });

  expect(response.status).toBe(400);
});

it('rejects booking a past event', async () => {
  const user = createUser('bookings.past@example.com');
  const event = createEvent({
    code: 'BOOK-PAST-001',
    dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  });

  const response = await request(app)
    .post(`/api/events/${event.id}/book`)
    .set('Authorization', `Bearer ${user.token}`)
    .send({ tickets: 1 });

  expect(response.status).toBe(400);
});

it('returns only the logged-in user bookings', async () => {
  const user = createUser('bookings.mine@example.com');
  const otherUser = createUser('bookings.other@example.com');
  const event = createEvent({ code: 'BOOK-MINE-001', seatsAvailable: 20 });
  const ownBooking = await request(app)
    .post(`/api/events/${event.id}/book`)
    .set('Authorization', `Bearer ${user.token}`)
    .send({ tickets: 2 });
  const otherBooking = await request(app)
    .post(`/api/events/${event.id}/book`)
    .set('Authorization', `Bearer ${otherUser.token}`)
    .send({ tickets: 1 });

  expect(ownBooking.status).toBe(201);
  expect(otherBooking.status).toBe(201);

  const response = await request(app)
    .get('/api/bookings/me')
    .set('Authorization', `Bearer ${user.token}`);
  const eventDetails = db
    .prepare('SELECT name, venue, dateTime FROM events WHERE id = ?')
    .get(event.id);

  expect(response.status).toBe(200);
  expect(response.body.data).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        id: ownBooking.body.data.id,
        eventName: eventDetails.name,
        venue: eventDetails.venue,
        dateTime: eventDetails.dateTime,
      }),
    ]),
  );
  expect(response.body.data).not.toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: otherBooking.body.data.id }),
    ]),
  );
});

it('cancels a booking and returns its seats to the event', async () => {
  const user = createUser('bookings.cancel@example.com');
  const event = createEvent({ code: 'BOOK-CANCEL-001' });
  const booking = await request(app)
    .post(`/api/events/${event.id}/book`)
    .set('Authorization', `Bearer ${user.token}`)
    .send({ tickets: 2 });

  expect(booking.status).toBe(201);

  const response = await request(app)
    .post(`/api/bookings/${booking.body.data.id}/cancel`)
    .set('Authorization', `Bearer ${user.token}`);
  const updatedEvent = db
    .prepare('SELECT seatsAvailable FROM events WHERE id = ?')
    .get(event.id);

  expect(response.status).toBe(200);
  expect(updatedEvent.seatsAvailable).toBe(event.seatsAvailable);
});

it('does not return seats again when the same booking is cancelled twice', async () => {
  const user = createUser('bookings.cancel-twice@example.com');
  const event = createEvent({ code: 'BOOK-CANCEL-TWICE-001' });
  const booking = await request(app)
    .post(`/api/events/${event.id}/book`)
    .set('Authorization', `Bearer ${user.token}`)
    .send({ tickets: 2 });

  expect(booking.status).toBe(201);

  const cancelUrl = `/api/bookings/${booking.body.data.id}/cancel`;
  const firstCancellation = await request(app)
    .post(cancelUrl)
    .set('Authorization', `Bearer ${user.token}`);
  const seatsAfterFirstCancellation = db
    .prepare('SELECT seatsAvailable FROM events WHERE id = ?')
    .get(event.id).seatsAvailable;
  const secondCancellation = await request(app)
    .post(cancelUrl)
    .set('Authorization', `Bearer ${user.token}`);
  const seatsAfterSecondCancellation = db
    .prepare('SELECT seatsAvailable FROM events WHERE id = ?')
    .get(event.id).seatsAvailable;

  expect(firstCancellation.status).toBe(200);
  expect(secondCancellation.status).toBeGreaterThanOrEqual(400);
  expect(seatsAfterSecondCancellation).toBe(seatsAfterFirstCancellation);
});

it('rejects cancelling another user booking', async () => {
  const owner = createUser('bookings.owner@example.com');
  const otherUser = createUser('bookings.cancel-other@example.com');
  const event = createEvent({ code: 'BOOK-CANCEL-OTHER-001' });
  const booking = await request(app)
    .post(`/api/events/${event.id}/book`)
    .set('Authorization', `Bearer ${owner.token}`)
    .send({ tickets: 2 });

  expect(booking.status).toBe(201);

  const response = await request(app)
    .post(`/api/bookings/${booking.body.data.id}/cancel`)
    .set('Authorization', `Bearer ${otherUser.token}`);
  const unchangedEvent = db
    .prepare('SELECT seatsAvailable FROM events WHERE id = ?')
    .get(event.id);

  expect(response.status).toBeGreaterThanOrEqual(400);
  expect(unchangedEvent.seatsAvailable).toBe(event.seatsAvailable - 2);
});
