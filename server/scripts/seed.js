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
