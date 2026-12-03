import { Router } from 'express';
import {
  getGenerationJob,
  runPreviewGeneration,
  startGenerationJob,
} from '../services/generation.service.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { AppError, asyncHandler } from '../middlewares/error.middleware.js';

const router = Router();

const PREVIEW_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const PREVIEW_MAX_REQUESTS = 3;
const previewHitsByIp = new Map();

const pruneTimer = setInterval(() => {
  const cutoff = Date.now() - PREVIEW_WINDOW_MS;
  for (const [ip, timestamps] of previewHitsByIp.entries()) {
    const active = timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      previewHitsByIp.delete(ip);
    } else {
      previewHitsByIp.set(ip, active);
    }
  }
}, PREVIEW_WINDOW_MS);

if (typeof pruneTimer.unref === 'function') {
  pruneTimer.unref();
}

/**
 * Lightweight in-memory IP rate limiter (3 requests/hour) for public preview.
 */
function previewRateLimiter(req, res, next) {
  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
    req.ip ||
    req.socket?.remoteAddress ||
    'unknown';

  const now = Date.now();
  const cutoff = now - PREVIEW_WINDOW_MS;
  const activeTimestamps = (previewHitsByIp.get(clientIp) || []).filter(
    (ts) => ts > cutoff
  );

  if (activeTimestamps.length >= PREVIEW_MAX_REQUESTS) {
    const oldest = activeTimestamps[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + PREVIEW_WINDOW_MS - now) / 1000)
    );
    res.setHeader('Retry-After', String(retryAfterSeconds));
    return next(
      new AppError(
        'Preview rate limit exceeded. Maximum 3 requests per hour.',
        429,
        'RATE_LIMIT_EXCEEDED',
        { retryAfterSeconds }
      )
    );
  }

  activeTimestamps.push(now);
  previewHitsByIp.set(clientIp, activeTimestamps);
  return next();
}

/**
 * POST /api/v1/generations
 * Start an asynchronous portfolio generation job and return 202 with jobId.
 */
router.post(
  '/generations',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const username = req.body?.username || req.user?.githubUsername;
    if (!username || typeof username !== 'string' || !username.trim()) {
      throw new AppError(
        'GitHub username is required',
        400,
        'INVALID_USERNAME'
      );
    }

    const { jobId, generation } = await startGenerationJob({
      userId,
      username,
      forceRefresh: Boolean(req.body?.forceRefresh),
    });

    res.status(202).json({
      success: true,
      data: {
        jobId,
        status: generation.status,
      },
    });
  })
);

/**
 * GET /api/v1/generations/:jobId/stream
 * Server-Sent Events (SSE) endpoint streaming generation step events.
 */
router.get(
  '/generations/:jobId/stream',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { jobId } = req.params;
    const jobState = await getGenerationJob(jobId);

    if (!jobState) {
      throw new AppError(
        'Generation job not found',
        404,
        'GENERATION_NOT_FOUND'
      );
    }

    const requestUserId = req.user?.id || req.user?._id;
    if (
      requestUserId &&
      jobState.generation?.userId &&
      String(jobState.generation.userId) !== String(requestUserId)
    ) {
      throw new AppError('Access denied to generation job', 403, 'FORBIDDEN');
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (eventName, payload) => {
      res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    // Job already completed or persisted without active in-memory emitter
    if (!jobState.inMemory) {
      const { generation } = jobState;
      for (const step of generation.steps || []) {
        sendEvent('step', step);
      }
      if (generation.status === 'FAILED') {
        sendEvent('failed', {
          status: 'FAILED',
          error: { message: 'Generation failed' },
        });
      } else {
        sendEvent('completed', {
          status: generation.status,
          githubCalls: generation.githubCalls,
          cacheHits: generation.cacheHits,
        });
      }
      return res.end();
    }

    const { inMemory } = jobState;

    // Replay steps already recorded before SSE connection attached
    for (const step of inMemory.steps) {
      sendEvent('step', step);
    }

    if (inMemory.status === 'COMPLETED') {
      sendEvent('completed', inMemory.result);
      return res.end();
    }

    if (inMemory.status === 'FAILED') {
      sendEvent('failed', inMemory.error);
      return res.end();
    }

    const heartbeat = setInterval(() => {
      res.write(': keep-alive\n\n');
    }, 25000);

    const onStep = (payload) => sendEvent('step', payload);
    const onCompleted = (payload) => {
      sendEvent('completed', payload);
      cleanup();
      res.end();
    };
    const onFailed = (payload) => {
      sendEvent('failed', payload);
      cleanup();
      res.end();
    };

    function cleanup() {
      clearInterval(heartbeat);
      inMemory.emitter.off('step', onStep);
      inMemory.emitter.off('completed', onCompleted);
      inMemory.emitter.off('failed', onFailed);
    }

    inMemory.emitter.on('step', onStep);
    inMemory.emitter.on('completed', onCompleted);
    inMemory.emitter.on('failed', onFailed);
    req.on('close', cleanup);
  })
);

/**
 * POST /api/v1/preview
 * Rate-limited (3/hour per IP) unsaved preview generation for any GitHub username.
 */
router.post(
  '/preview',
  previewRateLimiter,
  asyncHandler(async (req, res) => {
    const { username } = req.body || {};
    if (!username || typeof username !== 'string' || !username.trim()) {
      throw new AppError(
        'GitHub username is required',
        400,
        'INVALID_USERNAME'
      );
    }

    const preview = await runPreviewGeneration(username);

    res.status(200).json({
      success: true,
      data: preview,
    });
  })
);

export default router;
