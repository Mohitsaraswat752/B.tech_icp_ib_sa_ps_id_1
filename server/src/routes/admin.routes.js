import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import User from '../models/User.js';
import Portfolio from '../models/Portfolio.js';
import Generation from '../models/Generation.js';
import ApiQuota from '../models/ApiQuota.js';
import { requireAuth, requireAdmin } from '../middlewares/auth.middleware.js';
import { AppError, asyncHandler } from '../middlewares/error.middleware.js';

const router = Router();

router.use(requireAuth, requireAdmin);

const moderatePortfolioSchema = z.object({
  action: z.enum(['TAKEDOWN', 'RESTORE'], {
    errorMap: () => ({ message: 'Action must be TAKEDOWN or RESTORE' }),
  }),
  reason: z
    .string({ required_error: 'Reason is required (min 5 chars)' })
    .trim()
    .min(5, 'Reason is required (min 5 chars)'),
});

function formatPortfolioRow(portfolio) {
  const owner =
    portfolio.ownerId && typeof portfolio.ownerId === 'object'
      ? portfolio.ownerId
      : null;

  return {
    id: portfolio._id.toString(),
    slug: portfolio.slug || null,
    username: owner?.githubUsername || portfolio.slug || 'unknown',
    ownerEmail: owner?.email || '',
    ownerName: owner?.name || '',
    templateId: portfolio.templateId || 'minimal',
    status: portfolio.status,
    isPublished: portfolio.status === 'PUBLISHED',
    isTakenDown: portfolio.status === 'TAKEN_DOWN',
    updatedAt: portfolio.updatedAt,
    createdAt: portfolio.createdAt,
  };
}

function formatGenerationJob(job) {
  const failedStep = (job.steps || []).find(
    (s) => s.status === 'FAILED' || s.error
  );
  const startedMs = job.startedAt ? new Date(job.startedAt).getTime() : null;
  const finishedMs = job.finishedAt ? new Date(job.finishedAt).getTime() : null;
  const durationMs =
    startedMs !== null && finishedMs !== null
      ? Math.max(0, finishedMs - startedMs)
      : (job.steps || []).reduce((acc, s) => acc + (Number(s.ms) || 0), 0);

  return {
    id: job._id.toString(),
    username: job.username,
    status: job.status,
    durationMs,
    startedAt: job.startedAt || null,
    finishedAt: job.finishedAt || null,
    githubCalls: job.githubCalls || 0,
    cacheHits: job.cacheHits || 0,
    error: failedStep?.error || null,
  };
}

/**
 * GET /api/v1/admin/stats
 * Aggregate platform KPI counts, recent generation jobs, and portfolios.
 */
router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const [
      totalUsers,
      totalPortfolios,
      publishedPortfolios,
      takenDownPortfolios,
      totalGenerations,
      recentJobsRaw,
      portfoliosRaw,
      latestQuota,
    ] = await Promise.all([
      User.countDocuments(),
      Portfolio.countDocuments(),
      Portfolio.countDocuments({ status: 'PUBLISHED' }),
      Portfolio.countDocuments({ status: 'TAKEN_DOWN' }),
      Generation.countDocuments(),
      Generation.find().sort({ startedAt: -1, _id: -1 }).limit(10).lean(),
      Portfolio.find()
        .populate('ownerId', 'email name githubUsername')
        .sort({ updatedAt: -1 })
        .limit(100)
        .lean(),
      ApiQuota.findOne().sort({ sampledAt: -1, _id: -1 }).lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        counts: {
          totalUsers,
          totalPortfolios,
          publishedPortfolios,
          takenDownPortfolios,
          totalGenerations,
        },
        latestQuota: latestQuota
          ? {
              remaining: latestQuota.remaining,
              limit:
                latestQuota.tokenType === 'GITHUB_APP_TOKEN' ? 5000 : 60,
              resetAt: latestQuota.resetAt,
              sampledAt: latestQuota.sampledAt,
              tokenType: latestQuota.tokenType,
            }
          : null,
        recentGenerations: recentJobsRaw.map(formatGenerationJob),
        portfolios: portfoliosRaw.map(formatPortfolioRow),
      },
    });
  })
);

/**
 * GET /api/v1/admin/portfolios
 * List portfolios with optional search and status filters for moderation.
 */
router.get(
  '/portfolios',
  asyncHandler(async (req, res) => {
    const statusFilter =
      typeof req.query?.status === 'string' && req.query.status.trim()
        ? req.query.status.trim().toUpperCase()
        : null;
    const search =
      typeof req.query?.search === 'string'
        ? req.query.search.trim().toLowerCase()
        : '';

    const query = statusFilter && statusFilter !== 'ALL' ? { status: statusFilter } : {};

    const portfoliosRaw = await Portfolio.find(query)
      .populate('ownerId', 'email name githubUsername')
      .sort({ updatedAt: -1 })
      .limit(200)
      .lean();

    let rows = portfoliosRaw.map(formatPortfolioRow);
    if (search) {
      rows = rows.filter(
        (row) =>
          row.username.toLowerCase().includes(search) ||
          row.ownerEmail.toLowerCase().includes(search) ||
          (row.slug && row.slug.toLowerCase().includes(search))
      );
    }

    return res.status(200).json({
      success: true,
      data: rows,
    });
  })
);

/**
 * GET /api/v1/admin/quota
 * Return chronological GitHub API quota telemetry (last 50 samples).
 */
router.get(
  '/quota',
  asyncHandler(async (req, res) => {
    const records = await ApiQuota.find()
      .sort({ sampledAt: -1, _id: -1 })
      .limit(50)
      .lean();

    const chronological = records.reverse().map((entry) => ({
      id: entry._id.toString(),
      sampledAt: entry.sampledAt,
      recordedAt: entry.sampledAt,
      remaining: entry.remaining,
      limit: entry.tokenType === 'GITHUB_APP_TOKEN' ? 5000 : 60,
      resetAt: entry.resetAt,
      tokenType: entry.tokenType,
      source: entry.tokenType,
    }));

    return res.status(200).json({
      success: true,
      data: chronological,
    });
  })
);

/**
 * PATCH /api/v1/admin/portfolios/:id
 * Moderate a portfolio (TAKEDOWN or RESTORE) with a mandatory audit reason.
 */
router.patch(
  '/portfolios/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Portfolio not found', 404, 'PORTFOLIO_NOT_FOUND');
    }

    const parsed = moderatePortfolioSchema.safeParse(req.body ?? {});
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

    const { action, reason } = parsed.data;
    const portfolio = await Portfolio.findById(id).populate(
      'ownerId',
      'email name githubUsername'
    );

    if (!portfolio) {
      throw new AppError('Portfolio not found', 404, 'PORTFOLIO_NOT_FOUND');
    }

    portfolio.status = action === 'TAKEDOWN' ? 'TAKEN_DOWN' : 'DRAFT';
    await portfolio.save();

    return res.status(200).json({
      success: true,
      data: {
        ...formatPortfolioRow(portfolio),
        moderation: {
          action,
          reason,
          moderatedBy: req.user.id,
          moderatedAt: new Date().toISOString(),
        },
      },
    });
  })
);

export default router;
