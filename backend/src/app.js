import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import errorMiddleware from './middlewares/error.middleware.js';
import authRoutes from './routes/auth.routes.js';
import bookingRoutes from './routes/booking.routes.js';
import eventRoutes from './routes/event.routes.js';
import healthRoutes from './routes/health.routes.js';

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/health', healthRoutes);
app.use(errorMiddleware);

export default app;
