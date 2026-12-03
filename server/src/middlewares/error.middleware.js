export class AppError extends Error {
  /**
   * Custom operational error with HTTP status and machine-readable error code.
   * @param {string} message
   * @param {number} [statusCode=500]
   * @param {string} [code='INTERNAL_SERVER_ERROR']
   * @param {*} [details=null]
   */
  constructor(
    message,
    statusCode = 500,
    code = 'INTERNAL_SERVER_ERROR',
    details = null
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Wrap async Express route handlers so rejected promises forward to errorHandler.
 * @param {Function} fn
 * @returns {Function}
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      details: null,
    },
  });
}

/**
 * Normalize Mongoose and operational errors into a consistent API error payload.
 * @param {Error} err
 * @returns {{ statusCode: number, code: string, message: string, details: * }}
 */
function normalizeError(err) {
  if (err instanceof AppError) {
    return {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details ?? null,
    };
  }

  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));

    return {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details,
    };
  }

  if (err?.name === 'CastError') {
    return {
      statusCode: 400,
      code: 'INVALID_ID',
      message: `Invalid ${err.path || 'identifier'}: ${err.value}`,
      details: { path: err.path, value: err.value },
    };
  }

  if (err?.code === 11000) {
    const fields = err.keyValue ? Object.keys(err.keyValue) : [];
    return {
      statusCode: 409,
      code: 'DUPLICATE_KEY',
      message: fields.length
        ? `Duplicate value for field(s): ${fields.join(', ')}`
        : 'Duplicate key error',
      details: err.keyValue ?? null,
    };
  }

  if (err instanceof SyntaxError && err.type === 'entity.parse.failed') {
    return {
      statusCode: 400,
      code: 'INVALID_JSON',
      message: 'Malformed JSON request body',
      details: null,
    };
  }

  return {
    statusCode: err?.statusCode || 500,
    code: err?.code || 'INTERNAL_SERVER_ERROR',
    message: err?.message || 'Internal server error',
    details: err?.details ?? null,
  };
}

/**
 * Central Express error-handling middleware.
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const normalized = normalizeError(err);

  return res.status(normalized.statusCode).json({
    success: false,
    error: {
      code: normalized.code,
      message: normalized.message,
      details: normalized.details,
    },
  });
}

export default errorHandler;
