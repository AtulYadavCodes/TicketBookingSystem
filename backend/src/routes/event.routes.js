import { Router } from 'express';
import {
  createEvent,
  getEvents,
  searchEvents,
} from '../controllers/event.controller.js';
import { adminOnly, verifyJWT } from '../middlewares/Auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/search', verifyJWT, asyncHandler(searchEvents));
router.get('/', verifyJWT, asyncHandler(getEvents));
router.post('/', verifyJWT, adminOnly, asyncHandler(createEvent));

export default router;
