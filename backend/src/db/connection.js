import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { DEFAULT_DB_PATH } from '../constants.js';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const configuredPath = process.env.DB_PATH || DEFAULT_DB_PATH;
const dbPath = path.resolve(projectRoot, configuredPath);

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('foreign_keys = ON');
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user'
  )
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    venue TEXT NOT NULL,
    category TEXT NOT NULL,
    dateTime TEXT NOT NULL,
    ticketPrice REAL NOT NULL,
    seatsAvailable INTEGER NOT NULL
  )
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL REFERENCES users(id),
    eventId INTEGER NOT NULL REFERENCES events(id),
    tickets INTEGER NOT NULL,
    totalPrice REAL NOT NULL,
    bookedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status TEXT NOT NULL DEFAULT 'confirmed'
  )
`);

export default db;
