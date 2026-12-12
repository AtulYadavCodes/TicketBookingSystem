import bcrypt from "bcryptjs";
import db from "../db/connection.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

import jwt from "jsonwebtoken";

export const register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, "Name, email, and password are required");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  let result;
  try {
    result = db
      .prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)")
      .run(name, email, hashedPassword);
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      throw new ApiError(409, "Email already registered");
    }
    throw error;
  }
  const user = db
    .prepare("SELECT id, name, email, role FROM users WHERE id = ?")
    .get(result.lastInsertRowid);

  res
    .status(201)
    .json(new ApiResponse(201, user, "User registered successfully"));
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, "email, and password are required");
  }

  const user = db
    .prepare(
      "SELECT id, name, email, password, role FROM users WHERE email = ?",
    )
    .get(email);
  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }
  const isPasswordCorrect = await bcrypt.compare(password, user.password);
  if (!isPasswordCorrect) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" },
  );
  res.status(200).json(
    new ApiResponse(
      200,
      {
        token,
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      "User logged in successfully",
    ),
  );
};
