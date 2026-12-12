import 'dotenv/config';
import bcrypt from 'bcryptjs';

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
  console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set to seed an admin.');
  process.exitCode = 1;
} else {
  const { default: db } = await import('./connection.js');

  try {
    const existingUser = db
      .prepare('SELECT role FROM users WHERE email = ?')
      .get(email);

    if (existingUser) {
      if (existingUser.role === 'admin') {
        console.log('Admin already exists.');
      } else {
        console.error(
          'Email already belongs to a non-admin user. No changes were made.',
        );
        process.exitCode = 1;
      }
    } else {
      const hashedPassword = await bcrypt.hash(password, 10);
      db.prepare(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ).run('Admin', email, hashedPassword, 'admin');
      console.log('Admin created successfully.');
    }
  } finally {
    db.close();
  }
}
