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

export default db;
