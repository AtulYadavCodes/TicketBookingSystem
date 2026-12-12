import db from '../db/connection.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

const allowedCategories = new Set([
  'concert',
  'conference',
  'sports',
  'theatre',
]);

const eventColumns =
  'id, code, name, venue, category, dateTime, ticketPrice, seatsAvailable';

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

export const getEvents = (req, res) => {
  const events = db
    .prepare(
      `SELECT ${eventColumns}
       FROM events
       WHERE julianday(dateTime) > julianday('now')
       ORDER BY julianday(dateTime)`,
    )
    .all();

  res
    .status(200)
    .json(new ApiResponse(200, events, 'Events fetched successfully'));
};

export const searchEvents = (req, res) => {
  const filters = [];
  const values = [];
  const query = req.query;

  for (const [parameter, column, partialMatch] of [
    ['name', 'name', true],
    ['venue', 'venue', true],
    ['category', 'category', false],
  ]) {
    const value = query[parameter];
    if (value !== undefined) {
      if (typeof value !== 'string') {
        throw new ApiError(400, `Invalid ${parameter} filter`);
      }

      filters.push(`${column} ${partialMatch ? 'LIKE' : '='} ?`);
      values.push(partialMatch ? `%${value}%` : value);
    }
  }

  for (const [parameter, operator] of [
    ['dateFrom', '>='],
    ['dateTo', '<='],
  ]) {
    const value = query[parameter];
    if (value !== undefined) {
      if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) {
        throw new ApiError(400, `Invalid ${parameter} filter`);
      }

      filters.push(`date(dateTime) ${operator} date(?)`);
      values.push(value);
    }
  }

  for (const [parameter, operator] of [
    ['minPrice', '>='],
    ['maxPrice', '<='],
  ]) {
    const value = query[parameter];
    if (value !== undefined) {
      const price = Number(value);
      if (typeof value !== 'string' || value.trim() === '' || !Number.isFinite(price)) {
        throw new ApiError(400, `Invalid ${parameter} filter`);
      }

      filters.push(`ticketPrice ${operator} ?`);
      values.push(price);
    }
  }

  const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const events = db
    .prepare(
      `SELECT ${eventColumns}
       FROM events
       ${whereClause}
       ORDER BY julianday(dateTime)`,
    )
    .all(...values);

  res
    .status(200)
    .json(new ApiResponse(200, events, 'Events fetched successfully'));
};
