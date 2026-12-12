import { expect, it, jest } from '@jest/globals';
import { verifyJWT } from '../src/middlewares/Auth.middleware.js';

it('rejects a request without a bearer token', async () => {
  const req = { headers: {} };
  const res = {};
  const next = jest.fn();

  await verifyJWT(req, res, next);

  expect(next).toHaveBeenCalledWith(
    expect.objectContaining({ statusCode: 401 }),
  );
});
