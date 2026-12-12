import db from '../db/connection.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

const allowedCategories = new Set([
  'concert',
  'conference',
  'sports',
  'theatre',
]);

export const createEvent = (req, res) => {
  const {
    code,
    name,
    venue,
    category,
    dateTime,
    ticketPrice,
    seatsAvailable,
  } = req.body ?? {};

  const textFields = [code, name, venue, category, dateTime];
  if (
    textFields.some(
      (value) => typeof value !== 'string' || value.trim() === '',
    ) ||
    !Number.isFinite(ticketPrice) ||
    !Number.isInteger(seatsAvailable)
  ) {
    throw new ApiError(400, 'All event fields are required');
  }

  if (!allowedCategories.has(category)) {
    throw new ApiError(400, 'Invalid event category');
  }

  if (!Number.isFinite(Date.parse(dateTime)) || Date.parse(dateTime) <= Date.now()) {
    throw new ApiError(400, 'Event date must be in the future');
  }

  let result;
  try {
    result = db
      .prepare(
        `INSERT INTO events
          (code, name, venue, category, dateTime, ticketPrice, seatsAvailable)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        code.trim(),
        name.trim(),
        venue.trim(),
        category,
        dateTime,
        ticketPrice,
        seatsAvailable,
      );
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new ApiError(409, 'Event code already exists');
    }
    throw error;
  }

  const event = db
    .prepare(
      `SELECT id, code, name, venue, category, dateTime, ticketPrice, seatsAvailable
       FROM events WHERE id = ?`,
    )
    .get(result.lastInsertRowid);

  res
    .status(201)
    .json(new ApiResponse(201, event, 'Event created successfully'));
};
