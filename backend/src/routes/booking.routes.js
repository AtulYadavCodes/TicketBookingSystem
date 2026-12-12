import { Router } from 'express';
import {
  cancelBooking,
  getMyBookings,
} from '../controllers/booking.controller.js';
import { verifyJWT } from '../middlewares/Auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/me', verifyJWT, asyncHandler(getMyBookings));
router.post('/:id/cancel', verifyJWT, asyncHandler(cancelBooking));

export default router;
