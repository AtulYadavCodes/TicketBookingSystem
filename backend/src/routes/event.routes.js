import { Router } from 'express';
import { createEvent } from '../controllers/event.controller.js';
import { adminOnly, verifyJWT } from '../middlewares/Auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/', verifyJWT, adminOnly, asyncHandler(createEvent));

export default router;
