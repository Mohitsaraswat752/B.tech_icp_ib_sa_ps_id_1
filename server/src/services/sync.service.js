import Portfolio from '../models/Portfolio.js';
import Snapshot from '../models/Snapshot.js';
import User from '../models/User.js';
import { fetchGitHubSnapshot } from './github.service.js';
import { AppError } from '../middlewares/error.middleware.js';

const SYNC_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Re-fetch a user's GitHub snapshot and merge non-edited fields into their Portfolio.
 * Enforces a 10-minute cooldown between sync operations.
 * @param {string} userId
 */
export async function syncPortfolio(userId) {
  if (!userId) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  const portfolio = await Portfolio.findOne({ ownerId: userId });
  if (!portfolio) {
    throw new AppError('Portfolio not found', 404, 'PORTFOLIO_NOT_FOUND');
  }

  if (portfolio.lastSyncedAt) {
    const elapsedMs = Date.now() - new Date(portfolio.lastSyncedAt).getTime();
    if (elapsedMs < SYNC_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((SYNC_COOLDOWN_MS - elapsedMs) / 1000);
      throw new AppError(
        'Sync cooldown is active. Please wait before syncing again.',
        429,
        'SYNC_COOLDOWN_ACTIVE',
        { retryAfterSeconds }
      );
    }
  }

  let githubUsername = '';
  const user = await User.findById(userId);
  if (user?.githubUsername) {
    githubUsername = user.githubUsername;
  } else if (portfolio.snapshotId) {
    const previousSnapshot = await Snapshot.findById(portfolio.snapshotId);
    githubUsername = previousSnapshot?.githubUsername || '';
  }

  if (!githubUsername) {
    throw new AppError(
      'GitHub username is required to sync portfolio',
      400,
      'GITHUB_USERNAME_REQUIRED'
    );
  }

  const { snapshot, githubCalls, cacheHits } = await fetchGitHubSnapshot(
    githubUsername,
    { forceRefresh: true }
  );

  const profile = snapshot?.profile || {};
  const freshReposById = new Map(
    (snapshot?.repos || []).map((repo) => [Number(repo.id), repo])
  );

  if (!portfolio.headline?.isEdited && profile.name) {
    portfolio.headline = {
      value: profile.name,
      isEdited: false,
    };
  }

  if (!portfolio.bio?.isEdited) {
    portfolio.bio = {
      value: profile.bio ?? portfolio.bio?.value ?? '',
      isEdited: false,
    };
  }

  for (const project of portfolio.projects || []) {
    const freshRepo = freshReposById.get(Number(project.repoId));
    if (!freshRepo) {
      project.isMissing = true;
      continue;
    }

    project.isMissing = false;
    if (!project.description?.isEdited) {
      project.description = {
        value: freshRepo.description || '',
        isEdited: false,
      };
    }
  }

  portfolio.snapshotId = snapshot._id;
  portfolio.lastSyncedAt = new Date();
  await portfolio.save();

  return {
    portfolio,
    snapshotId: snapshot._id,
    githubCalls,
    cacheHits,
  };
}

export default {
  syncPortfolio,
};
