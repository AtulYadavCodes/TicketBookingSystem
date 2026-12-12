import { afterEach, expect, it } from '@jest/globals';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';

const scriptPath = fileURLToPath(
  new URL('../src/db/seedAdmin.js', import.meta.url),
);
let tempDirectory;

afterEach(() => {
  if (tempDirectory) {
    rmSync(tempDirectory, { recursive: true, force: true });
    tempDirectory = undefined;
  }
});

it('creates an admin with a bcrypt-hashed password', async () => {
  tempDirectory = mkdtempSync(path.join(os.tmpdir(), 'ticket-booking-admin-'));
  const databasePath = path.join(tempDirectory, 'seed-test.db');
  const database = new Database(databasePath);

  database.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user'
    )
  `);
  database.close();

  const result = spawnSync(process.execPath, [scriptPath], {
    encoding: 'utf8',
    env: {
      ...process.env,
      ADMIN_EMAIL: 'seed.admin@example.com',
      ADMIN_PASSWORD: 'seed-password',
      DB_PATH: databasePath,
    },
  });

  expect(result.status).toBe(0);

  const secondRun = spawnSync(process.execPath, [scriptPath], {
    encoding: 'utf8',
    env: {
      ...process.env,
      ADMIN_EMAIL: 'seed.admin@example.com',
      ADMIN_PASSWORD: 'seed-password',
      DB_PATH: databasePath,
    },
  });

  expect(secondRun.status).toBe(0);
  expect(secondRun.stdout.trim()).toBe('Admin already exists.');

  const seededDatabase = new Database(databasePath, { readonly: true });
  const admin = seededDatabase
    .prepare('SELECT name, email, password, role FROM users')
    .get();
  seededDatabase.close();

  expect(admin).toMatchObject({
    name: 'Admin',
    email: 'seed.admin@example.com',
    role: 'admin',
  });
  expect(await bcrypt.compare('seed-password', admin.password)).toBe(true);
});
