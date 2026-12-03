import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import Portfolio from '../models/Portfolio.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { AppError, asyncHandler } from '../middlewares/error.middleware.js';

const router = Router();

const BCRYPT_ROUNDS = 12;
const JWT_EXPIRES_IN = '7d';
const DUMMY_PASSWORD_HASH =
  '$2b$12$CwTycUXWue0Thq9StjUM0uJ8hN6p9i3M0S4nZ9dJ6pQeX2nQ8a9xK';

const registerSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please enter a valid email address')
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters'),
  githubUsername: z
    .string()
    .trim()
    .transform((val) => val.toLowerCase())
    .optional(),
  name: z.string().trim().optional(),
});

const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please enter a valid email address')
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

function parseBody(schema, body) {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new AppError(
      details[0]?.message || 'Validation failed',
      400,
      'VALIDATION_ERROR',
      details
    );
  }
  return parsed.data;
}

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(
      'JWT secret is not configured',
      500,
      'AUTH_CONFIG_ERROR'
    );
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      ...(user.githubUsername ? { githubUsername: user.githubUsername } : {}),
    },
    secret,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    githubUsername: user.githubUsername || null,
    role: user.role,
  };
}

/**
 * POST /api/v1/auth/register
 * Create a new creator account and return JWT + sanitized user payload.
 */
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { email, password, githubUsername, name } = parseBody(
      registerSchema,
      req.body
    );

    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError(
        'An account with this email already exists',
        409,
        'EMAIL_ALREADY_EXISTS'
      );
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const resolvedName =
      name && name.length > 0
        ? name
        : githubUsername && githubUsername.length > 0
        ? githubUsername
        : email.split('@')[0];

    const user = await User.create({
      email,
      passwordHash,
      name: resolvedName,
      role: 'CREATOR',
      ...(githubUsername ? { githubUsername } : {}),
    });

    const token = signToken(user);
    const safeUser = sanitizeUser(user);

    return res.status(201).json({
      success: true,
      token,
      user: safeUser,
      data: {
        token,
        user: safeUser,
      },
    });
  })
);

/**
 * POST /api/v1/auth/login
 * Authenticate an existing user with constant-time password verification.
 */
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = parseBody(loginSchema, req.body);

    const user = await User.findOne({ email }).select('+passwordHash');
    const isPasswordValid = await bcrypt.compare(
      password,
      user?.passwordHash || DUMMY_PASSWORD_HASH
    );

    if (!user || !user.passwordHash || !isPasswordValid) {
      throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    if (user.isActive === false) {
      throw new AppError('Account is disabled', 403, 'ACCOUNT_DISABLED');
    }

    const token = signToken(user);
    const safeUser = sanitizeUser(user);

    return res.status(200).json({
      success: true,
      token,
      user: safeUser,
      data: {
        token,
        user: safeUser,
      },
    });
  })
);

/**
 * GET /api/v1/auth/me
 * Return authenticated user details along with portfolio status summary.
 */
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    const portfolio = await Portfolio.findOne({ ownerId: user._id }).select(
      'slug status templateId updatedAt'
    );

    const safeUser = sanitizeUser(user);
    const userWithStatus = {
      ...safeUser,
      hasPortfolio: Boolean(portfolio),
      username: user.githubUsername || portfolio?.slug || null,
      slug: portfolio?.slug || null,
      portfolioStatus: portfolio?.status || null,
      isPublished: portfolio?.status === 'PUBLISHED',
    };

    return res.status(200).json({
      success: true,
      user: userWithStatus,
      data: {
        user: userWithStatus,
      },
    });
  })
);

export default router;
