import { Router } from 'express';
import Portfolio from '../models/Portfolio.js';
import { syncPortfolio } from '../services/sync.service.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { AppError, asyncHandler } from '../middlewares/error.middleware.js';

const router = Router();

function requireUserId(req) {
  const userId = req.user?.id || req.user?._id;
  if (!userId) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }
  return userId;
}

function extractIncomingValue(field) {
  if (typeof field === 'string') {
    return { provided: true, value: field };
  }
  if (field && typeof field === 'object' && typeof field.value === 'string') {
    return { provided: true, value: field.value };
  }
  return { provided: false, value: undefined };
}

/**
 * GET /api/v1/portfolios/me
 * Fetch the authenticated user's portfolio.
 */
router.get(
  '/portfolios/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const portfolio = await Portfolio.findOne({ ownerId: userId });

    if (!portfolio) {
      throw new AppError('Portfolio not found', 404, 'PORTFOLIO_NOT_FOUND');
    }

    res.status(200).json({
      success: true,
      data: portfolio,
    });
  })
);

/**
 * PATCH /api/v1/portfolios/me
 * Update editable portfolio fields and automatically flag modified copy with isEdited: true.
 */
router.patch(
  '/portfolios/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const portfolio = await Portfolio.findOne({ ownerId: userId });

    if (!portfolio) {
      throw new AppError('Portfolio not found', 404, 'PORTFOLIO_NOT_FOUND');
    }

    const body = req.body || {};

    const incomingHeadline = extractIncomingValue(body.headline);
    if (incomingHeadline.provided) {
      const prevValue = portfolio.headline?.value ?? '';
      const wasEdited = Boolean(portfolio.headline?.isEdited);
      portfolio.headline = {
        value: incomingHeadline.value,
        isEdited: wasEdited || incomingHeadline.value !== prevValue,
      };
    }

    const incomingBio = extractIncomingValue(body.bio);
    if (incomingBio.provided) {
      const prevValue = portfolio.bio?.value ?? '';
      const wasEdited = Boolean(portfolio.bio?.isEdited);
      portfolio.bio = {
        value: incomingBio.value,
        isEdited: wasEdited || incomingBio.value !== prevValue,
      };
    }

    if (Array.isArray(body.projects)) {
      const existingByRepoId = new Map(
        (portfolio.projects || []).map((proj) => [Number(proj.repoId), proj])
      );

      portfolio.projects = body.projects.map((incomingProj, idx) => {
        const repoId = Number(incomingProj.repoId);
        const existing = existingByRepoId.get(repoId);

        const incomingDesc = extractIncomingValue(incomingProj.description);
        const prevDesc = existing?.description?.value ?? '';
        const prevEdited = Boolean(existing?.description?.isEdited);

        const description = incomingDesc.provided
          ? {
              value: incomingDesc.value,
              isEdited: prevEdited || incomingDesc.value !== prevDesc,
            }
          : existing?.description || { value: '', isEdited: false };

        return {
          repoId: Number.isNaN(repoId) ? existing?.repoId : repoId,
          title: incomingProj.title ?? existing?.title ?? '',
          description,
          tags: Array.isArray(incomingProj.tags)
            ? incomingProj.tags
            : existing?.tags || [],
          liveUrl: incomingProj.liveUrl ?? existing?.liveUrl ?? '',
          repoUrl: incomingProj.repoUrl ?? existing?.repoUrl ?? '',
          visible:
            incomingProj.visible !== undefined
              ? Boolean(incomingProj.visible)
              : existing?.visible ?? true,
          order: incomingProj.order ?? existing?.order ?? idx,
          score: incomingProj.score ?? existing?.score ?? 0,
          isMissing:
            incomingProj.isMissing !== undefined
              ? Boolean(incomingProj.isMissing)
              : existing?.isMissing ?? false,
        };
      });
    }

    if (body.slug !== undefined) {
      portfolio.slug = body.slug;
    }

    if (Array.isArray(body.sections)) {
      portfolio.sections = body.sections;
    }

    if (typeof body.templateId === 'string' && body.templateId.trim()) {
      portfolio.templateId = body.templateId.trim();
    }

    if (body.theme && typeof body.theme === 'object') {
      portfolio.theme = {
        ...(portfolio.theme?.toObject?.() || portfolio.theme || {}),
        ...(body.theme.accent !== undefined ? { accent: body.theme.accent } : {}),
        ...(body.theme.mode !== undefined ? { mode: body.theme.mode } : {}),
        ...(body.theme.fontPair !== undefined
          ? { fontPair: body.theme.fontPair }
          : {}),
      };
    }

    await portfolio.save();

    res.status(200).json({
      success: true,
      data: portfolio,
    });
  })
);

/**
 * POST /api/v1/portfolios/me/publish
 * Publish the authenticated user's portfolio.
 */
router.post(
  '/portfolios/me/publish',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const portfolio = await Portfolio.findOne({ ownerId: userId });

    if (!portfolio) {
      throw new AppError('Portfolio not found', 404, 'PORTFOLIO_NOT_FOUND');
    }

    if (req.body?.slug) {
      portfolio.slug = req.body.slug;
    }

    if (!portfolio.slug) {
      throw new AppError(
        'A valid slug is required before publishing',
        400,
        'SLUG_REQUIRED'
      );
    }

    portfolio.status = 'PUBLISHED';
    await portfolio.save();

    res.status(200).json({
      success: true,
      data: portfolio,
    });
  })
);

/**
 * POST /api/v1/portfolios/me/unpublish
 * Revert the authenticated user's portfolio back to DRAFT.
 */
router.post(
  '/portfolios/me/unpublish',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const portfolio = await Portfolio.findOne({ ownerId: userId });

    if (!portfolio) {
      throw new AppError('Portfolio not found', 404, 'PORTFOLIO_NOT_FOUND');
    }

    portfolio.status = 'DRAFT';
    await portfolio.save();

    res.status(200).json({
      success: true,
      data: portfolio,
    });
  })
);

/**
 * POST /api/v1/portfolios/me/sync
 * Trigger GitHub snapshot re-sync with 10-minute cooldown and edit preservation.
 */
router.post(
  '/portfolios/me/sync',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const result = await syncPortfolio(userId);

    res.status(200).json({
      success: true,
      data: result.portfolio,
      meta: {
        snapshotId: result.snapshotId,
        githubCalls: result.githubCalls,
        cacheHits: result.cacheHits,
      },
    });
  })
);

/**
 * GET /api/v1/public/portfolios/:slug
 * Public endpoint returning a published portfolio by slug.
 */
router.get(
  '/public/portfolios/:slug',
  asyncHandler(async (req, res) => {
    const slug = (req.params.slug || '').trim().toLowerCase();
    const portfolio = await Portfolio.findOne({ slug });

    if (!portfolio || portfolio.status !== 'PUBLISHED') {
      throw new AppError(
        'Published portfolio not found',
        404,
        'PORTFOLIO_NOT_FOUND'
      );
    }

    res.status(200).json({
      success: true,
      data: portfolio,
    });
  })
);

export default router;
