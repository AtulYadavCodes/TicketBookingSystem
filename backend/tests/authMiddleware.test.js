import { expect, it, jest } from '@jest/globals';
import authMiddleware from '../src/middlewares/auth.middleware.js';

it('rejects a request without a bearer token', () => {
  const req = { headers: {} };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  const next = jest.fn();

  authMiddleware(req, res, next);

  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
});
