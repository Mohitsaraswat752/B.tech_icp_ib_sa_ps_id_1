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
  {
    user: {
      name: 'Maya Nair',
      email: 'creator2@demo.com',
      password: 'Demo@123',
      githubUsername: 'maya-systems',
      role: 'CREATOR',
    },
    slug: 'maya-systems',
    templateId: 'bento',
    theme: {
      accent: '#06B6D4',
      mode: 'dark',
      fontPair: 'modern-grotesk',
    },
    headline: 'Distributed Systems & Applied ML Infrastructure Engineer',
    bio: 'Designing high-throughput inference gateways, observability pipelines, and resilient Go/Python microservices.',
    profile: {
      name: 'Maya Nair',
      bio: 'ML infrastructure & distributed backend engineer working with Go, Python, and Kubernetes.',
      avatarUrl: 'https://avatars.githubusercontent.com/u/202002?v=4',
      location: 'Hyderabad, India',
      blog: 'https://mayanair.io',
      followers: 615,
      publicRepos: 34,
    },
    languages: {
      Go: 15,
      Python: 11,
      Rust: 5,
      Shell: 3,
    },
    repos: [
      {
        id: 202001,
        name: 'vector-router',
        description: 'Low-latency Go reverse proxy with semantic request caching and circuit breaking.',
        homepage: 'https://vector-router.dev',
        stars: 486,
        forks: 41,
        language: 'Go',
        topics: ['Go', 'Distributed Systems', 'Proxy', 'Redis'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(3),
        readmeExcerpt: 'Semantic cache proxy supporting OpenTelemetry metrics and health probes.',
      },
      {
        id: 202002,
        name: 'eval-harness',
        description: 'Automated LLM prompt regression and structured JSON benchmark suite in Python.',
        homepage: 'https://eval-harness.readthedocs.io',
        stars: 229,
        forks: 19,
        language: 'Python',
        topics: ['Python', 'Evaluation', 'LLM', 'Pytest'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(9),
        readmeExcerpt: 'Deterministic schema assertions and latency histograms for model releases.',
      },
      {
        id: 202003,
        name: 'kube-cost-lens',
        description: 'Kubernetes DaemonSet exporting per-namespace GPU and memory utilization telemetry.',
        homepage: '',
        stars: 174,
        forks: 15,
        language: 'Go',
        topics: ['Kubernetes', 'Prometheus', 'Go', 'Observability'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(21),
        readmeExcerpt: 'Lightweight Prometheus exporter for multi-tenant cluster cost attribution.',
      },
      {
        id: 202004,
        name: 'parquet-stream',
        description: 'Streaming Arrow-to-Parquet batch writer in Rust with S3 multipart uploads.',
        homepage: '',
        stars: 112,
        forks: 8,
        language: 'Rust',
        topics: ['Rust', 'Apache Arrow', 'Parquet'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(62),
        readmeExcerpt: 'Zero-copy Arrow record batch writer for analytics ingestion pipelines.',
      },
    ],
    sections: [
      {
        type: 'skills',
        items: [
          { title: 'Systems', tags: ['Go', 'Rust', 'Kubernetes', 'gRPC'] },
          { title: 'AI & Telemetry', tags: ['Python', 'OpenTelemetry', 'Prometheus', 'Apache Arrow'] },
        ],
      },
    ],
  },
  {
    user: {
      name: 'Rohan Kulkarni',
      email: 'creator3@demo.com',
      password: 'Demo@123',
      githubUsername: 'rohan-cli',
      role: 'CREATOR',
    },
    slug: 'rohan-cli',
    templateId: 'terminal',
    theme: {
      accent: '#A3E635',
      mode: 'dark',
      fontPair: 'mono-terminal',
    },
    headline: 'DevTools, Compilers & Terminal Productivity Engineer',
    bio: 'Crafting fast CLI utilities, language servers, and zero-dependency developer workflows in Rust, C, and Node.js.',
    profile: {
      name: 'Rohan Kulkarni',
      bio: 'CLI & compiler tooling builder shipping fast terminal applications.',
      avatarUrl: 'https://avatars.githubusercontent.com/u/303003?v=4',
      location: 'Pune, India',
      blog: 'https://rohancli.dev',
      followers: 530,
      publicRepos: 41,
    },
    languages: {
      Rust: 18,
      C: 9,
      TypeScript: 8,
      Shell: 6,
    },
    repos: [
      {
        id: 303001,
        name: 'tty-mux',
        description: 'Lightweight terminal multiplexer in Rust with vim keybindings and JSON session state.',
        homepage: 'https://tty-mux.dev',
        stars: 640,
        forks: 52,
        language: 'Rust',
        topics: ['Rust', 'Terminal', 'TUI', 'POSIX'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(2),
        readmeExcerpt: 'Fast PTY multiplexer with persistent layouts and scriptable IPC.',
      },
      {
        id: 303002,
        name: 'env-vault',
        description: 'Encrypted local .env secrets manager using age keys and shell hooks.',
        homepage: 'https://env-vault.sh',
        stars: 295,
        forks: 21,
        language: 'Rust',
        topics: ['Security', 'CLI', 'Rust', 'DevTools'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(15),
        readmeExcerpt: 'Zero-config per-directory secret injection for bash, zsh, and fish.',
      },
      {
        id: 303003,
        name: 'mini-lsp',
        description: 'Educational Language Server Protocol implementation for custom config DSLs.',
        homepage: '',
        stars: 162,
        forks: 18,
        language: 'TypeScript',
        topics: ['LSP', 'Compilers', 'TypeScript', 'AST'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(34),
        readmeExcerpt: 'Incremental parser diagnostics, hover docs, and jump-to-definition.',
      },
      {
        id: 303004,
        name: 'git-pulse',
        description: 'Terminal commit velocity and contributor heatmap analyzer for local git repos.',
        homepage: '',
        stars: 98,
        forks: 11,
        language: 'C',
        topics: ['Git', 'C', 'CLI', 'Analytics'],
        isFork: false,
        archived: false,
        pushedAt: daysAgo(58),
        readmeExcerpt: 'Single-binary git log analyzer rendering ANSI sparklines.',
      },
    ],
    sections: [
      {
        type: 'skills',
        items: [
          { title: 'Core Stack', tags: ['Rust', 'C', 'TypeScript', 'Shell'] },
          { title: 'Tooling', tags: ['LLVM', 'LSP', 'POSIX', 'Git Internals'] },
        ],
      },
    ],
  },
];

/**
 * Upsert Admin and Creator users along with realistic Snapshot and PUBLISHED Portfolio records.
 * @returns {Promise<{ adminId: any, creators: Array<{ email: string, slug: string, templateId: string }> }>}
 */
export async function seedDatabase() {
  const adminPasswordHash = await hashPassword(ADMIN_SEED.password);
  const adminUser = await User.findOneAndUpdate(
    { email: ADMIN_SEED.email },
    {
      $set: {
        name: ADMIN_SEED.name,
        email: ADMIN_SEED.email,
        passwordHash: adminPasswordHash,
        role: ADMIN_SEED.role,
        isActive: ADMIN_SEED.isActive,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const creatorPasswordHash = await hashPassword('Demo@123');
  const seededCreators = [];

  for (const entry of CREATOR_SEEDS) {
    const user = await User.findOneAndUpdate(
      { email: entry.user.email },
      {
        $set: {
          name: entry.user.name,
          email: entry.user.email,
          passwordHash: creatorPasswordHash,
          githubUsername: entry.user.githubUsername,
          role: entry.user.role,
          isActive: true,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const now = new Date();
    await Snapshot.deleteMany({ githubUsername: entry.user.githubUsername });
    const snapshot = await Snapshot.create({
      githubUsername: entry.user.githubUsername,
      profile: entry.profile,
      repos: entry.repos,
      languages: entry.languages,
      etags: { profile: `W/"seed-${entry.slug}-profile"` },
      fetchedAt: now,
      expiresAt: futureExpiry(),
    });

    const projects = mapSnapshotReposToPortfolioProjects(
      entry.user.githubUsername,
      entry.repos
    );

    await Portfolio.findOneAndUpdate(
      { ownerId: user._id },
      {
        $set: {
          ownerId: user._id,
          slug: entry.slug,
          status: 'PUBLISHED',
          headline: { value: entry.headline, isEdited: false },
          bio: { value: entry.bio, isEdited: false },
          projects,
          sections: entry.sections,
          templateId: entry.templateId,
          theme: entry.theme,
          snapshotId: snapshot._id,
          lastSyncedAt: now,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    seededCreators.push({
      email: entry.user.email,
      slug: entry.slug,
      templateId: entry.templateId,
    });
  }

  return {
    adminId: adminUser._id,
    creators: seededCreators,
  };
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  connectDatabase()
    .then(async (uri) => {
      const summary = await seedDatabase();
      console.log(`Seeded MongoDB (${uri}):`, JSON.stringify(summary, null, 2));
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect().catch(() => {});
    });
}
