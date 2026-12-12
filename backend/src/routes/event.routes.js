import { Router } from 'express';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  getEvents,
  searchEvents,
  updateEvent,
} from '../controllers/event.controller.js';
import { createBooking } from '../controllers/booking.controller.js';
import { adminOnly, verifyJWT } from '../middlewares/Auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/search', verifyJWT, asyncHandler(searchEvents));
router.get('/', verifyJWT, asyncHandler(getEvents));
router.post('/:id/book', verifyJWT, asyncHandler(createBooking));
router.post('/', verifyJWT, adminOnly, asyncHandler(createEvent));
router.put('/:id', verifyJWT, adminOnly, asyncHandler(updateEvent));
router.delete('/:id', verifyJWT, adminOnly, asyncHandler(deleteEvent));
router.post('/:id/add-seats', verifyJWT, adminOnly, asyncHandler(addEventSeats));

export default router;
