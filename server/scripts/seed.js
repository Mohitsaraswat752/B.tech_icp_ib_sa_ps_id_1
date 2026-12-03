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
