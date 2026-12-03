import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Snapshot from '../src/models/Snapshot.js';
import Portfolio from '../src/models/Portfolio.js';

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/github_portfolio';
const SNAPSHOT_TTL_DAYS = 30;

async function loadEnvIfAvailable() {
  try {
    const dotenv = await import('dotenv');
    if (typeof dotenv.config === 'function') {
      dotenv.config();
    }
  } catch {
    // dotenv is optional if environment variables are injected by the runtime.
  }
}

async function connectDatabase() {
  await loadEnvIfAvailable();
  const uri =
    process.env.MONGODB_URI || process.env.MONGO_URI || DEFAULT_MONGODB_URI;
  await mongoose.connect(uri);
  return uri;
}

/**
 * Hash a plaintext password using bcryptjs, bcrypt, or Node crypto.scryptSync fallback.
 * @param {string} plainPassword
 * @returns {Promise<string>}
 */
async function hashPassword(plainPassword) {
  for (const pkgName of ['bcryptjs', 'bcrypt']) {
    try {
      const mod = await import(pkgName);
      const lib = mod.default || mod;
      if (typeof lib?.hash === 'function') {
        return await lib.hash(plainPassword, 10);
      }
    } catch {
      // Try next hashing provider.
    }
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

const ADMIN_SEED = {
  name: 'Platform Admin',
  email: 'admin@demo.com',
  password: 'Admin@123',
  role: 'ADMIN',
  isActive: true,
};

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function futureExpiry(days = SNAPSHOT_TTL_DAYS) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function mapSnapshotReposToPortfolioProjects(githubUsername, repos) {
  return repos.map((repo, idx) => ({
    repoId: repo.id,
    title: repo.name,
    description: {
      value: repo.description,
      isEdited: false,
    },
    tags: repo.topics?.length ? repo.topics.slice(0, 5) : [repo.language || 'Code'],
    liveUrl: repo.homepage || '',
    repoUrl: `https://github.com/${githubUsername}/${repo.name}`,
    visible: true,
    order: idx,
    score: Number((92 - idx * 4.5).toFixed(2)),
    isMissing: false,
  }));
}

const CREATOR_SEEDS = [
  {
    user: {
      name: 'Aarav Mehta',
      email: 'creator1@demo.com',
      password: 'Demo@123',
      githubUsername: 'aarav-mehta',
      role: 'CREATOR',
    },
    slug: 'aarav-mehta',
    templateId: 'minimal',
    theme: {
      accent: '#4F46E5',
      mode: 'light',
      fontPair: 'editorial-sans',
    },
    headline: 'Full-Stack TypeScript Engineer & Design Systems Architect',
    bio: 'Building accessible web platforms, developer tooling, and low-latency APIs with TypeScript, Next.js, and PostgreSQL.',
    profile: {
      name: 'Aarav Mehta',
      bio: 'Full-stack engineer focused on TypeScript, Next.js, and developer experience.',
      avatarUrl: 'https://avatars.githubusercontent.com/u/101001?v=4',
      location: 'Bengaluru, India',
      blog: 'https://aaravmehta.dev',
      followers: 420,
      publicRepos: 28,
    },
    languages: {
      TypeScript: 14,
      JavaScript: 6,
      Python: 4,
      CSS: 4,
    },
    repos: [
      {
        id: 101001,
        name: 'prism-ui',
        description: 'Zero-runtime accessible React component primitives with Tailwind CSS tokens.',
        homepage: 'https://prism-ui.dev',
        stars: 312,
        forks: 29,
        language: 'TypeScript',
        topics: ['TypeScript', 'React', 'Design Systems', 'A11y'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(4),
        readmeExcerpt: 'Accessible headless React primitives and WCAG AA design tokens.',
      },
      {
        id: 101002,
        name: 'edge-rate-guard',
        description: 'Sliding-window distributed rate limiter middleware for Next.js and Express.',
        homepage: 'https://rate-guard.vercel.app',
        stars: 148,
        forks: 14,
        language: 'TypeScript',
        topics: ['TypeScript', 'Redis', 'Express', 'Middleware'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(12),
        readmeExcerpt: 'Redis-backed sliding window limiter with deterministic retry headers.',
      },
      {
        id: 101003,
        name: 'schema-diff-cli',
        description: 'CLI tool comparing PostgreSQL migrations against Prisma and Drizzle schemas.',
        homepage: '',
        stars: 89,
        forks: 7,
        language: 'TypeScript',
        topics: ['PostgreSQL', 'CLI', 'Node.js'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(27),
        readmeExcerpt: 'Detects destructive column drops and missing indexes in CI.',
      },
      {
        id: 101004,
        name: 'mdx-docs-kit',
        description: 'Fast static documentation starter powered by Next.js App Router and Shiki.',
        homepage: 'https://mdx-kit.dev',
        stars: 64,
        forks: 9,
        language: 'TypeScript',
        topics: ['Next.js', 'MDX', 'Documentation'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(45),
        readmeExcerpt: 'File-system routed MDX docs with full-text search index.',
      },
    ],
    sections: [
      {
        type: 'skills',
        items: [
          { title: 'Frontend', tags: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS'] },
          { title: 'Backend & Data', tags: ['Node.js', 'PostgreSQL', 'Redis', 'REST APIs'] },
        ],
      },
    ],
  },
];
