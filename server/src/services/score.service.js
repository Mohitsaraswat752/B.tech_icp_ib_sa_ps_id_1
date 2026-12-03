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

/**
 * Parse repository pushedAt timestamp in milliseconds since epoch.
 * @param {object} repo
 * @returns {number}
 */
function getPushedAtTimestamp(repo) {
  const raw = repo?.pushedAt ?? repo?.pushed_at;
  if (!raw) {
    return 0;
  }
  const timestamp = raw instanceof Date ? raw.getTime() : new Date(raw).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

/**
 * Compute recencyFactor in [0, 1]: 1.0 if pushed within 30 days,
 * decaying linearly to 0 at 2 years (730 days).
 * @param {object} repo
 * @param {number} [nowMs=Date.now()]
 * @returns {number}
 */
export function computeRecencyFactor(repo, nowMs = Date.now()) {
  const pushedAtMs = getPushedAtTimestamp(repo);
  if (!pushedAtMs) {
    return 0;
  }

  const ageDays = (nowMs - pushedAtMs) / DAY_MS;
  if (ageDays <= FULL_RECENCY_DAYS) {
    return 1.0;
  }
  if (ageDays >= ZERO_RECENCY_DAYS) {
    return 0;
  }

  return (ZERO_RECENCY_DAYS - ageDays) / (ZERO_RECENCY_DAYS - FULL_RECENCY_DAYS);
}

/**
 * Compute readmeQuality in [0, 1] from explicit metric, README text richness,
 * or repository description fallback (when README is fetched later in pipeline).
 * @param {object} repo
 * @returns {number}
 */
export function computeReadmeQuality(repo) {
  if (
    typeof repo?.readmeQuality === 'number' &&
    Number.isFinite(repo.readmeQuality)
  ) {
    return Math.min(1, Math.max(0, repo.readmeQuality));
  }

  const readmeText =
    typeof repo?.readmeExcerpt === 'string'
      ? repo.readmeExcerpt.trim()
      : typeof repo?.readme === 'string'
        ? repo.readme.trim()
        : '';

  if (readmeText.length > 0) {
    const lengthScore = Math.min(0.7, (readmeText.length / 1000) * 0.7);
    const hasHeading = /^#{1,3}\s+\S/m.test(readmeText) ? 0.15 : 0;
    const hasCodeOrLink =
      /```[\s\S]*?```|\[[^\]]+\]\([^)]+\)/.test(readmeText) ? 0.15 : 0;
    return Math.min(1, lengthScore + hasHeading + hasCodeOrLink);
  }

  const desc = typeof repo?.description === 'string' ? repo.description.trim() : '';
  if (!desc) {
    return 0;
  }

  return Math.min(0.6, Math.max(0.2, desc.length / 120));
}

/**
 * Score a single repository using the weighted portfolio ranking formula.
 * @param {object} repo
 * @param {number} [nowMs=Date.now()]
 * @returns {number}
 */
export function scoreRepo(repo, nowMs = Date.now()) {
  const starPoints = computeStarScore(repo);
  const recencyFactor = computeRecencyFactor(repo, nowMs);
  const readmeQuality = computeReadmeQuality(repo);
  const homepagePoints =
    typeof repo?.homepage === 'string' && repo.homepage.trim() ? 15 : 0;
  const topicsPoints =
    Array.isArray(repo?.topics) && repo.topics.length > 0 ? 10 : 0;

  const rawScore =
    starPoints +
    25 * recencyFactor +
    20 * readmeQuality +
    homepagePoints +
    topicsPoints;

  return Math.round(rawScore * 100) / 100;
}

/**
 * Comparator sorting repositories by descending score, tie-breaking by pushedAt descending.
 * @param {object} a
 * @param {object} b
 * @returns {number}
 */
function compareScoredRepos(a, b) {
  if (b.score !== a.score) {
    return b.score - a.score;
  }

  const pushedDiff = getPushedAtTimestamp(b) - getPushedAtTimestamp(a);
  if (pushedDiff !== 0) {
    return pushedDiff;
  }

  const starsDiff =
    Number(b.stars ?? b.stargazers_count ?? 0) -
    Number(a.stars ?? a.stargazers_count ?? 0);
  if (starsDiff !== 0) {
    return starsDiff;
  }

  return Number(a.id ?? 0) - Number(b.id ?? 0);
}

/**
 * Pure function that filters, scores, and ranks repositories for portfolio generation.
 *
 * @param {Array<object>} repos
 * @param {object} [_profile]
 * @param {{ now?: number | Date }} [options]
 * @returns {{ topCandidates: Array<object>, featuredIds: Array<number>, scoredRepos: Array<object> }}
 */
export function scoreAndSelectRepos(repos = [], _profile = null, options = {}) {
  if (!Array.isArray(repos)) {
    return { topCandidates: [], featuredIds: [], scoredRepos: [] };
  }

  const nowMs =
    options?.now instanceof Date
      ? options.now.getTime()
      : typeof options?.now === 'number' && Number.isFinite(options.now)
        ? options.now
        : Date.now();

  const scoredRepos = repos
    .map(toPlainRepo)
    .filter(isEligibleRepo)
    .map((repo) => ({
      ...repo,
      score: scoreRepo(repo, nowMs),
    }))
    .sort(compareScoredRepos);

  const topCandidates = scoredRepos.slice(0, TOP_CANDIDATES_LIMIT);
  const featuredIds = scoredRepos
    .slice(0, FEATURED_LIMIT)
    .map((repo) => repo.id)
    .filter((id) => id !== undefined && id !== null);

  const result = {
    topCandidates,
    featuredIds,
    scoredRepos,
  };

  // Provide non-enumerable alias consumed by generation.service.js
  Object.defineProperty(result, 'selectedRepos', {
    value: topCandidates,
    enumerable: false,
  });

  return result;
}

export default {
  isEligibleRepo,
  computeStarScore,
  computeRecencyFactor,
  computeReadmeQuality,
  scoreRepo,
  scoreAndSelectRepos,
};
