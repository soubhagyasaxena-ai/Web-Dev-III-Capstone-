// One place turns every error into the same JSON shape.
import { ApiError } from '../utils/errors.js';

export const notFound = (req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found.' } });

export function errorHandler(err, req, res, next) {
  let { status, code, message, fields } = err;
  if (!(err instanceof ApiError)) {
    if (err.code === 11000) [status, code, message] = [409, 'CONFLICT', 'That record already exists.'];
    else if (err.name === 'ValidationError' || err.name === 'CastError') [status, code, message] = [400, 'VALIDATION_ERROR', 'Some values are not valid.'];
    else if (err.type === 'entity.parse.failed') [status, code, message] = [400, 'VALIDATION_ERROR', 'The request body is not valid JSON.'];
    else {
      console.error(err); // details stay on the server
      [status, code, message] = [500, 'SERVER_ERROR', 'Something went wrong on the server.'];
    }
    fields = undefined;
  }
  res.status(status).json({ error: { code, message, fields } });
}
