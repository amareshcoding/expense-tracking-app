// Custom application error class
class AppError extends Error {
  constructor(message, statusCode, name = 'AppError') {
    super(message);
    this.statusCode = statusCode;
    this.name = name;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';

    Error.captureStackTrace(this, this.constructor);
  }
}

export const createError = (message, statusCode = 500, name) => {
  return new AppError(message, statusCode, name);
};

// Common error types
export const ValidationError = (message) =>
  createError(message, 400, 'ValidationError');
export const AuthenticationError = (message) =>
  createError(message, 401, 'AuthenticationError');
export const ForbiddenError = (message) =>
  createError(message, 403, 'ForbiddenError');
export const NotFoundError = (message) =>
  createError(message, 404, 'NotFoundError');
export const ConflictError = (message) =>
  createError(message, 409, 'ConflictError');
