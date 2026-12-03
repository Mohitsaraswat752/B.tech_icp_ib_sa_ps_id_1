import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware.js';

/**
 * Extract Bearer token from the Authorization header or SSE query string.
 * @param {import('express').Request} req
 * @returns {{ token: string | null, malformed: boolean }}
 */
function extractToken(req) {
  const authHeader = req.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.length > 0) {
    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || !parts[1]) {
      return { token: null, malformed: true };
    }
    return { token: parts[1], malformed: false };
  }

  // EventSource cannot attach custom Authorization headers in browsers
  const queryToken = req.query?.token;
  if (typeof queryToken === 'string' && queryToken.trim().length > 0) {
    return { token: queryToken.trim(), malformed: false };
  }

  return { token: null, malformed: false };
}

/**
 * Express middleware that verifies a JWT and attaches `req.user`.
 */
export function requireAuth(req, res, next) {
  const { token, malformed } = extractToken(req);

  if (malformed || !token) {
    return next(
      new AppError(
        malformed
          ? 'Malformed Authorization header. Expected Bearer <token>.'
          : 'Authentication required',
        401,
        'UNAUTHORIZED'
      )
    );
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(
      new AppError('JWT secret is not configured', 500, 'AUTH_CONFIG_ERROR')
    );
  }

  try {
    const decoded = jwt.verify(token, secret);
    const userId = decoded.id || decoded.sub || decoded._id;

    if (!userId) {
      return next(new AppError('Invalid token payload', 401, 'INVALID_TOKEN'));
    }

    req.user = {
      id: String(userId),
      _id: String(userId),
      email: decoded.email,
      role: decoded.role,
      ...(decoded.githubUsername
        ? { githubUsername: decoded.githubUsername }
        : {}),
    };

    return next();
  } catch (err) {
    if (err?.name === 'TokenExpiredError') {
      return next(new AppError('Token expired', 401, 'TOKEN_EXPIRED'));
    }
    if (err?.name === 'JsonWebTokenError' || err?.name === 'NotBeforeError') {
      return next(new AppError('Invalid token', 401, 'INVALID_TOKEN'));
    }
    return next(err);
  }
}

/**
 * Express middleware that ensures the authenticated user has ADMIN role.
 * Must be mounted after `requireAuth`.
 */
export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return next(
      new AppError('Forbidden: Admin access required', 403, 'FORBIDDEN')
    );
  }
  return next();
}

export default {
  requireAuth,
  requireAdmin,
};
