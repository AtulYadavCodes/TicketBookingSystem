import db from '../db/connection.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

const bookingColumns =
  'id, userId, eventId, tickets, totalPrice, bookedAt, status';

const createBookingTransaction = db.transaction((userId, eventId, tickets) => {
  const event = db
    .prepare(
      'SELECT id, dateTime, ticketPrice FROM events WHERE id = ?',
    )
    .get(eventId);

  if (!event) {
    throw new ApiError(404, 'Event not found');
  }

  const eventTimestamp = Date.parse(event.dateTime);
  if (!Number.isFinite(eventTimestamp) || eventTimestamp <= Date.now()) {
    throw new ApiError(400, 'Cannot book a past event');
  }

  const seatUpdate = db
    .prepare(
      `UPDATE events
       SET seatsAvailable = seatsAvailable - ?
       WHERE id = ? AND seatsAvailable >= ?`,
    )
    .run(tickets, eventId, tickets);

  if (seatUpdate.changes === 0) {
    throw new ApiError(400, 'Not enough seats available');
  }

  const result = db
    .prepare(
      `INSERT INTO bookings (userId, eventId, tickets, totalPrice)
       VALUES (?, ?, ?, ?)`,
    )
    .run(userId, eventId, tickets, event.ticketPrice * tickets);

  return db
    .prepare(`SELECT ${bookingColumns} FROM bookings WHERE id = ?`)
    .get(result.lastInsertRowid);
});

const cancelBookingTransaction = db.transaction((bookingId, userId) => {
  const booking = db
    .prepare(
      `SELECT b.id, b.userId, b.eventId, b.tickets, b.totalPrice, b.bookedAt,
              b.status, e.dateTime
       FROM bookings b
       JOIN events e ON e.id = b.eventId
       WHERE b.id = ?`,
    )
    .get(bookingId);

  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }
  if (booking.userId !== userId) {
    throw new ApiError(403, 'You cannot cancel another user booking');
  }

  const eventTimestamp = Date.parse(booking.dateTime);
  if (!Number.isFinite(eventTimestamp) || eventTimestamp <= Date.now()) {
    throw new ApiError(400, 'Cannot cancel after the event starts');
  }

  const cancellation = db
    .prepare(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = ? AND userId = ? AND status = 'confirmed'`,
    )
    .run(bookingId, userId);

  if (cancellation.changes === 0) {
    throw new ApiError(409, 'Booking is not confirmed');
  }

  db.prepare(
    'UPDATE events SET seatsAvailable = seatsAvailable + ? WHERE id = ?',
  ).run(booking.tickets, booking.eventId);

  return db
    .prepare(`SELECT ${bookingColumns} FROM bookings WHERE id = ?`)
    .get(bookingId);
});

export const createBooking = (req, res) => {
  const { tickets } = req.body ?? {};
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new ApiError(400, 'Tickets must be a whole number of at least one');
  }

  const booking = createBookingTransaction(
    req.user.id,
    req.params.id,
    tickets,
  );

  res
    .status(201)
    .json(new ApiResponse(201, booking, 'Booking created successfully'));
};

export const getMyBookings = (req, res) => {
  const bookings = db
    .prepare(
      `SELECT b.id, b.userId, b.eventId, b.tickets, b.totalPrice,
              b.bookedAt, b.status, e.name AS eventName, e.venue, e.dateTime
       FROM bookings b
       JOIN events e ON e.id = b.eventId
       WHERE b.userId = ?
       ORDER BY b.bookedAt DESC, b.id DESC`,
    )
    .all(req.user.id);

  res
    .status(200)
    .json(new ApiResponse(200, bookings, 'Bookings fetched successfully'));
};

export const cancelBooking = (req, res) => {
  const booking = cancelBookingTransaction(req.params.id, req.user.id);

  res
    .status(200)
    .json(new ApiResponse(200, booking, 'Booking cancelled successfully'));
};
