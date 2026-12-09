export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    Object.assign(this, { status, code, fields });
  }
}
export const invalid = (message, fields) => new ApiError(400, 'VALIDATION_ERROR', message, fields);
export const unauthorized = (message = 'Please log in again.') => new ApiError(401, 'UNAUTHORIZED', message);
export const forbidden = (message = 'You do not have permission to do that.') => new ApiError(403, 'FORBIDDEN', message);
export const missing = (what = 'Record') => new ApiError(404, 'NOT_FOUND', `${what} not found.`);
export const conflict = (message, fields) => new ApiError(409, 'CONFLICT', message, fields);
