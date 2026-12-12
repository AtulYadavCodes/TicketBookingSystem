import bcrypt from 'bcryptjs';
import db from '../db/connection.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export const register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required');
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const result = db
    .prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)')
    .run(name, email, hashedPassword);
  const user = db
    .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
    .get(result.lastInsertRowid);

  res
    .status(201)
    .json(new ApiResponse(201, user, 'User registered successfully'));
};
