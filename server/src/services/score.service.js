const DAY_MS = 24 * 60 * 60 * 1000;
const FULL_RECENCY_DAYS = 30;
const ZERO_RECENCY_DAYS = 730;
const TOP_CANDIDATES_LIMIT = 12;
const FEATURED_LIMIT = 6;

/**
 * Normalize a Mongoose subdocument or raw GitHub repository object into a plain object.
 * @param {object} repo
 * @returns {object}
 */
function toPlainRepo(repo) {
  if (!repo || typeof repo !== 'object') {
    return {};
  }
  return typeof repo.toObject === 'function' ? repo.toObject() : { ...repo };
}

/**
 * Determine whether a repository passes baseline portfolio eligibility filters.
 * Excludes forks, archived repositories, and zero-size repositories.
 * @param {object} repo
 * @returns {boolean}
 */
export function isEligibleRepo(repo) {
  if (!repo || typeof repo !== 'object') {
    return false;
  }
  if (repo.isFork === true || repo.fork === true) {
    return false;
  }
  if (repo.archived === true) {
    return false;
  }
  if (repo.size === 0) {
    return false;
  }
  return true;
}

/**
 * Compute logarithmic star contribution: 30 * (Math.log10(stars + 1) / Math.log10(101)).
 * @param {object} repo
 * @returns {number}
 */
export function computeStarScore(repo) {
  const rawStars = Number(repo?.stars ?? repo?.stargazers_count ?? 0);
  const stars = Number.isFinite(rawStars) && rawStars > 0 ? rawStars : 0;
  return 30 * (Math.log10(stars + 1) / Math.log10(101));
}
