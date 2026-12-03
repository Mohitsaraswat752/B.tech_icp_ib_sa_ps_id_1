# GitFolio AI — Automated Developer Portfolio & ATS Resume Generator

GitFolio AI turns any public GitHub profile into a customizable developer portfolio and a single-page, ATS-compliant PDF resume in under 30 seconds. Built with a decoupled Next.js + Node.js/Express monorepo architecture, it combines deterministic repository scoring, ETag-cached GitHub API ingestion, Server-Sent Events (SSE) progress streaming, and structured Gemini AI copywriting.

================================================================================
1. SYSTEM ARCHITECTURE & HIGH-SPEED 2-HOUR TECH STACK
================================================================================

Architecture Diagram:
[ Next.js 16 (App Router + TS) ]  <--- REST JSON & SSE Stream --->  [ Node.js + Express + Mongoose ]
  ├── SSR Public Pages (/u/:slug + OG)                               ├── Single-Door GitHub Gateway (Octokit + ETag)
  ├── Split-Pane Editor (@dnd-kit)                                   ├── Deterministic Repo Scorer
  ├── 3 Templates + Recharts Analytics                               ├── Gemini JSON Pipeline + Zod Validation
  ├── Client-Side PDF (@react-pdf/renderer)                          ├── Non-Destructive Sync Merger
  └── SSE EventSource Progress UI                                    └── MongoDB Atlas (TTL Snapshots + Portfolios)

Core Architectural Decisions:
1. Two-Layer Data Separation (Snapshots vs. Portfolios):
   - Snapshot stores raw GitHub API responses (profile, repos, languages, etags) with a MongoDB TTL index (expiresAt: 24h). Repeat generations within 24 hours return immediately from MongoDB with 0 GitHub API calls.
   - Portfolio stores the user's editable layer (bio, headline, projects, templateId, theme). Every editable field uses { value, isEdited: Boolean }. During a Sync, new GitHub data merges into Portfolio ONLY where isEdited === false.
2. Single-Door GitHub Gateway (github.service.js):
   - Every GitHub request goes through one wrapper. It checks MongoDB cache first, attaches If-None-Match ETag headers, logs x-ratelimit-remaining headers into ApiQuota, and fetches READMEs ONLY for the top 12 pre-scored repos.
3. Server-Sent Events (SSE) for Live Progress:
   - Runs the generation pipeline asynchronously in-memory and streams real-time progress events (FETCH_PROFILE, FETCH_REPOS, SCORE_REPOS, AI_DESCRIBE, complete) over HTTP text/event-stream (/api/v1/generations/:jobId/stream).
4. Client-Side ATS Resume Generation:
   - Uses @react-pdf/renderer in the browser to generate a crisp, single-page, single-column, selectable-text PDF directly from Portfolio state with zero backend Chromium overhead.

Tech Stack:
- Frontend: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons
- UI, Charts & PDF: @dnd-kit/core & @dnd-kit/sortable, recharts, @react-pdf/renderer, isomorphic-dompurify
- Backend: Node.js (v20.9+), Express.js, Mongoose, Server-Sent Events (SSE)
- GitHub & AI: @octokit/rest, @google/genai (Gemini Flash JSON Mode), zod
- Security & Auth: jsonwebtoken (JWT), bcrypt, helmet, cors, express-rate-limit
- Database: MongoDB Atlas (with TTL indexes)

================================================================================
2. REPOSITORY STRUCTURE & TEAM SPLIT (4 ISOLATED BRANCHES)
================================================================================

gh-portfolio/
├── client/                              # Next.js 16 App Router Frontend
│   └── src/
│       ├── app/
│       │   ├── (auth)/                  # /login & /signup pages (Member 4)
│       │   ├── admin/                   # /admin quota chart & takedown dashboard (Member 4)
│       │   ├── app/
│       │   │   ├── editor/              # Split-pane live portfolio editor (Member 4)
│       │   │   └── generate/            # Real-time SSE generation checklist (Member 4)
│       │   ├── preview/[username]/      # Unsaved instant GitHub preview (Mohit — Frontend)
│       │   ├── u/[slug]/                # SSR public portfolio + Open Graph tags (Mohit — Frontend)
│       │   └── page.tsx                 # Landing page (Mohit — Frontend)
│       ├── components/
│       │   ├── charts/                  # Recharts LanguageDonut (Mohit — Frontend)
│       │   ├── pdf/                     # @react-pdf/renderer ResumePDF (Member 2)
│       │   └── templates/               # Minimal, Bento, Terminal & TemplateRenderer (Mohit — Frontend)
│       └── types/                       # Shared PortfolioData TypeScript contracts (Mohit — Frontend)
├── server/                              # Node.js + Express REST & SSE API
│   ├── prompts/                         # Gemini structured prompt templates (Member 2)
│   ├── scripts/
│   │   └── seed.js                      # Demo admin + 3 creator portfolios seeder (Member 2)
│   └── src/
│       ├── middlewares/                 # auth.middleware.js (M4), error.middleware.js (M1)
│       ├── models/                      # User, Snapshot, Portfolio, Generation, ApiQuota (M1)
│       ├── routes/                      # auth/admin (M4), generation/portfolio (M1)
│       └── services/                    # github/generation/sync (M1), score/ai (M2)
├── SPEC.md                              # Locked API & Schema specification
├── PROMPTS.md                           # AI engineering prompt log
└── README.md                            # Project documentation

Phase 0 Setup (5 Minutes):
- Member 1 initializes the GitHub repo with empty /client and /server folders, SPEC.md, PROMPTS.md, and README.md on `main`.
- All 4 members clone the repo, open separate Google Antigravity IDE instances, and checkout their own branch:
  * Member 1: git checkout -b feat/backend-gateway
  * Member 2: git checkout -b feat/ai-scoring-pdf
  * Mohit — Frontend: git checkout -b feat/frontend-templates
  * Member 4: git checkout -b feat/auth-editor-admin

================================================================================
3. MEMBER 1 — BACKEND LEAD (Branch: feat/backend-gateway)
================================================================================

Antigravity IDE Prompt (Member 1):
You are working on branch `feat/backend-gateway` in a team monorepo. Do NOT modify `/client` or files belonging to AI/Auth modules (`ai.service.js`, `score.service.js`, `auth.routes.js`).

Build the core backend data models, GitHub API gateway, SSE generation pipeline, and Sync engine in `/server`:
1. Mongoose Models (`/server/src/models/`):
   - `User.js`: `name`, `email` (unique, lowercase), `passwordHash` (`select: false`), `githubUsername` (sparse), `role` (`['CREATOR', 'ADMIN']`, default `'CREATOR'`), `isActive` (default `true`).
   - `Snapshot.js`: `githubUsername` (indexed, lowercase), `profile` (`name, bio, avatarUrl, location, blog, followers, publicRepos`), `repos` (`[id, name, description, homepage, stars, forks, language, topics, isFork, archived, pushedAt, readmeExcerpt, etag]`), `languages` (Object map of bytes), `etags` (Object), `fetchedAt`, `expiresAt` (TTL index set to 24 hours).
   - `Portfolio.js`: `ownerId` (ref `User`, unique), `slug` (unique, lowercase, regex `/^[a-z0-9-]{3,30}$/`), `status` (`['DRAFT', 'GENERATING', 'READY', 'FAILED', 'PUBLISHED', 'TAKEN_DOWN']`), `headline` (`{ value: String, isEdited: Boolean }`), `bio` (`{ value: String, isEdited: Boolean }`), `projects` (`[repoId, title, description: { value, isEdited }, tags, liveUrl, repoUrl, visible, order, score, isMissing]`), `sections` (`[type, items]`), `templateId` (default `'minimal'`), `theme` (`{ accent, mode, fontPair }`), `snapshotId` (ref `Snapshot`), `lastSyncedAt`.
   - `Generation.js`: `userId`, `username`, `status`, `steps` (`[{ step, status, ms, error }]`), `githubCalls`, `cacheHits`, `startedAt`, `finishedAt`.
   - `ApiQuota.js`: `tokenType`, `remaining`, `resetAt`, `sampledAt`.
2. Single-Door GitHub Gateway (`/server/src/services/github.service.js`):
   - Use `@octokit/rest` with `process.env.GITHUB_APP_TOKEN`.
   - Check `Snapshot` cache first (`expiresAt > new Date()`). If valid and `!forceRefresh`, return cached snapshot (`cacheHit: true`, `githubCalls: 0`).
   - Otherwise, fetch profile (`users.getByUsername`) and paginate repos (`repos.listForUser`, `per_page: 100`, max 300 repos). Support `If-None-Match` ETags (`304 Not Modified` does not increment `githubCalls`).
   - Log `x-ratelimit-remaining` and `x-ratelimit-reset` headers into `ApiQuota` on every call. Throw structured `ApiError` (`404 GITHUB_USER_NOT_FOUND` or `403 RATE_LIMIT_EXCEEDED` with reset countdown).
   - Export `getCleanReadme(owner, repo)` that fetches README, base64-decodes it, strips HTML/badges, and trims to 6,000 chars.
3. SSE Generation & Sync (`/server/src/services/` & `/routes/`):
   - `POST /api/v1/generations` & `GET /api/v1/generations/:jobId/stream` (`text/event-stream`): Orchestrate `FETCH_PROFILE` -> `FETCH_REPOS` -> call `scoreAndSelectRepos` (import placeholder interface from `./score.service.js`) -> fetch READMEs for top 12 -> call `generatePortfolioCopy` (import placeholder from `./ai.service.js`) -> save `Snapshot` & `Portfolio`. Emit JSON events for each step.
   - `POST /api/v1/preview` (IP rate-limited 3/hr): Same pipeline without saving to `Portfolio`.
   - `GET /api/v1/portfolios/me`, `PATCH /api/v1/portfolios/me`, `POST /api/v1/portfolios/me/publish`, `POST /api/v1/portfolios/me/unpublish`, and `GET /api/v1/public/portfolios/:slug` (return 404 if status !== `'PUBLISHED'`).
   - `POST /api/v1/portfolios/me/sync` (10-min cooldown + concurrency lock): Re-fetch snapshot and merge into `Portfolio` ONLY where `isEdited === false`. Mark deleted GitHub repos as `isMissing: true`.
   - Central `error.middleware.js` returning `{ success: false, error: { code, message, details } }` with zero stack traces.

Member 1 Commit Sequence:
1. feat(models): add Mongoose schemas with TTL snapshot index and edit flags
2. feat(github): implement single-door Octokit service with ETag caching and quota tracking
3. feat(generation): add SSE streaming pipeline and IP rate-limited preview endpoint
4. feat(sync): implement non-destructive portfolio sync merge and central error handler [FINAL COMMIT]

================================================================================
4. MEMBER 2 — AI, SCORING & PDF LEAD (Branch: feat/ai-scoring-pdf)
================================================================================

Antigravity IDE Prompt (Member 2):
You are working on branch `feat/ai-scoring-pdf` in a team monorepo. Do NOT modify routes, UI templates, or auth files.

Build the deterministic repository scoring algorithm, Gemini AI structured content generator, database seed script, and client-side ATS Resume PDF generator:
1. Deterministic Scoring Service (`/server/src/services/score.service.js`):
   - Export pure function `scoreAndSelectRepos(repos)`:
   - Exclude any repo where `isFork === true`, `archived === true`, or `size === 0`.
   - Compute exact score: `score = 30 * (Math.log10(stars + 1) / Math.log10(101)) + 25 * recencyFactor + 20 * readmeQuality + (homepage ? 15 : 0) + (topics.length > 0 ? 10 : 0)` where `recencyFactor` is `1.0` if `pushedAt <= 30 days` ago, decaying linearly to `0` at `730 days` (2 years), and `readmeQuality` (`0..1`) scores README presence/length/headings.
   - Sort descending (tie-breaker: most recent `pushedAt`). Return `{ topCandidates: top 12 repos, featuredIds: top 6 repo IDs, scoredRepos: all non-excluded repos with scores }`.
2. Gemini AI Service (`/server/src/services/ai.service.js` & `/server/prompts/`):
   - Store prompt templates in `/server/prompts/describe-portfolio.md`.
   - Use `@google/genai` (`gemini-2.5-flash`) with `responseMimeType: "application/json"`.
   - Export `generatePortfolioCopy(profile, candidateReposWithReadmes)` which generates a 3-line developer bio, a punchy 1-line headline, and for each repo a `description` (<= 220 chars) and `tags` (1 to 5 tech tags).
   - Validate the parsed JSON strictly with `zod`. If validation or the API call fails, retry once; on second failure, return deterministic fallback copy using `profile.bio` and `repo.description` with `aiFallback: true` so generation never crashes.
3. Database Seed Script (`/server/scripts/seed.js`):
   - Connect to `process.env.MONGO_URI` and seed:
     - 1 Admin user: `admin@demo.com` / `Admin@123` (hashed with `bcrypt`).
     - 3 Creator users (`creator1@demo.com` to `creator3@demo.com` / `Demo@123`) each with a realistic `Snapshot` and `PUBLISHED` `Portfolio` using `minimal`, `bento`, and `terminal` templates respectively.
4. One-Page ATS Resume PDF (`/client/src/components/pdf/ResumePDF.tsx`):
   - Using `@react-pdf/renderer`, create a clean, single-page, single-column ATS-friendly PDF document component accepting `{ portfolio }` prop.
   - Must contain zero tables or decorative images in body text, clickable `<Link>` tags for GitHub/live URLs, top skills/languages, featured projects with bullet descriptions, and an exported `<DownloadResumeButton portfolio={portfolio} />` component.

Member 2 Commit Sequence:
1. feat(scoring): implement deterministic repo ranking formula and top-6 selector
2. feat(ai): add Gemini Flash JSON content generator with Zod schema and fallback
3. feat(seed): create database seed script with admin and 3 template demo portfolios
4. feat(pdf): build single-page ATS-compliant resume generator with react-pdf [FINAL COMMIT]

================================================================================
5. MEMBER 3 — FRONTEND & PUBLIC PORTFOLIO LEAD (Branch: feat/frontend-templates)
================================================================================

Antigravity IDE Prompt (Mohit — Frontend):
You are working on branch `feat/frontend-templates` in a team monorepo. Do NOT modify `/server` or `/client/src/app/app/*` (dashboard/editor) or `/client/src/app/admin/*`.

Build the shared TypeScript contracts, 3 visually distinct portfolio templates, landing page, instant preview page, and SSR public portfolio route in `/client`:
1. Shared Types (`/client/src/types/portfolio.ts`):
   - Define `PortfolioData` matching the backend `Portfolio` + `Snapshot` response (`slug`, `status`, `profile`, `headline`, `bio`, `projects`, `languages`, `sections`, `templateId`, `theme`, `lastSyncedAt`).
2. 3 Distinct Portfolio Templates (`/client/src/components/templates/`):
   - Sanitize all rendered bio/project text with `isomorphic-dompurify` (or render safely as plain text) to prevent XSS.
   - Every template must accept `{ data: PortfolioData, theme }`, respect `theme.accent`, be mobile-responsive (`360px` to desktop), and include the footer: `"Generated from public GitHub data."`
   - `MinimalTemplate.tsx`: Editorial light-mode layout (`#FAFAFA` bg, serif headings, generous whitespace, clean dividers, clickable project links).
   - `BentoTemplate.tsx`: Dark-mode CSS Grid bento layout (`#0B0D12` bg, `#151922` rounded cards, subtle borders, integrated `LanguageDonut` chart using `recharts`, featured project cards).
   - `TerminalTemplate.tsx`: Developer CLI aesthetic (monospace font, `$ whoami` hero prompt, `ls -la ./projects` grid, terminal status badges).
   - Export a unified `<TemplateRenderer data={data} />` switcher component.
3. Landing, Preview & SSR Public Pages:
   - `/client/src/app/page.tsx`: Developer-premium dark landing page (`#0B0D12` bg, `#4F46E5` Indigo CTA, `#A3E635` Lime accents) with a prominent GitHub username input that navigates to `/preview/[username]`, plus a 3-template showcase.
   - `/client/src/app/preview/[username]/page.tsx`: Calls `POST /api/v1/preview` on mount with loading skeleton, renders `<TemplateRenderer />`, and displays a sticky top banner: `"Unsaved Preview — Claim & Customize This Portfolio"` linking to `/signup?username=[username]`.
   - `/client/src/app/u/[slug]/page.tsx`: Server-rendered public portfolio page fetching `GET /api/v1/public/portfolios/:slug`. Implement `generateMetadata` for dynamic Open Graph title, description, and image tags. Call `notFound()` if the API returns 404.

Mohit — Frontend Commit Sequence:
1. feat(types): define shared PortfolioData TypeScript interfaces and TemplateRenderer
2. feat(templates): create Minimal, Bento with Recharts donut, and Terminal templates
3. feat(landing): build developer-dark landing page and live unsaved preview route
4. feat(public-ssr): add SSR public portfolio page with dynamic Open Graph metadata [FINAL COMMIT]

================================================================================
6. MEMBER 4 — AUTH, EDITOR & ADMIN LEAD (Branch: feat/auth-editor-admin)
================================================================================

Antigravity IDE Prompt (Member 4):
You are working on branch `feat/auth-editor-admin` in a team monorepo. Do NOT modify `/client/src/components/templates/*` or `/server/src/services/github.service.js`.

Build JWT authentication, role-based access control, the split-pane portfolio editor, live generation progress UI, and admin quota dashboard:
1. Backend Auth & Admin (`/server/src/middlewares/auth.middleware.js` & `/routes/`):
   - `auth.routes.js`: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`. Validate inputs with `zod`, hash passwords with `bcrypt` (cost 10), sign JWT access tokens (`{ userId, role }`).
   - `auth.middleware.js`: `requireAuth` (verifies Bearer JWT) and `requireAdmin` (returns `403 FORBIDDEN` if `req.user.role !== 'ADMIN'`).
   - `admin.routes.js` (protected by `requireAuth, requireAdmin`):
     - `GET /api/v1/admin/stats`: Total users, total portfolios, published count, recent generations.
     - `GET /api/v1/admin/quota`: Latest `ApiQuota` records for the quota chart.
     - `PATCH /api/v1/admin/portfolios/:id`: Set status to `'TAKEN_DOWN'` or `'PUBLISHED'` with a required `reason`.
2. Frontend Auth & Creator Flow (`/client/src/app/`):
   - `/login` and `/signup`: Clean dark-mode forms (`#151922` card on `#0B0D12` bg) with Zod validation, password toggle, and JWT storage. Pre-fill GitHub username if passed via `?username=` query param.
   - `/app/generate`: Input GitHub username -> `POST /api/v1/generations` -> connect `EventSource` to `/api/v1/generations/:jobId/stream` and display a vertical step checklist with live spinners, green checkmarks (`#A3E635`), elapsed ms per step, and automatic redirect to `/app/editor` on `complete`.
   - `/app/editor`: Split-screen workspace:
     - Left Panel: Tabs for Profile (`headline`, `bio`), Projects (drag-and-drop reorder via `@dnd-kit/sortable`, toggle visibility, edit description setting `isEdited: true`, "+ Add Custom Project" modal), and Design (`templateId` switcher for `minimal`/`bento`/`terminal`, `theme.accent` color picker).
     - Right Panel: Live preview rendering `<TemplateRenderer />` (imported from `@/components/templates/TemplateRenderer`) with Desktop/Mobile viewport toggle, Save button (`PATCH /api/v1/portfolios/me`), Sync button (`POST /api/v1/portfolios/me/sync`), Publish/Unpublish button, and `<DownloadResumeButton />`.
   - `/admin`: Admin dashboard displaying KPI cards, a Recharts line chart of GitHub API quota remaining, and a table of all portfolios with one-click Takedown/Restore actions.

Member 4 Commit Sequence:
1. feat(auth): implement JWT authentication, bcrypt hashing, and RBAC middleware
2. feat(generate-ui): build real-time SSE generation progress checklist screen
3. feat(editor): build split-pane live editor with dnd-kit reordering and theme controls
4. feat(admin): add admin stats, GitHub quota chart, and portfolio takedown controls [FINAL COMMIT]

================================================================================
7. FINAL MERGE PROTOCOL & ENVIRONMENT SETUP
================================================================================

Merge Order:
1. Member 1 merges `feat/backend-gateway` -> `main`
2. Member 2 merges `feat/ai-scoring-pdf` -> `main` (connects real `score.service.js` and `ai.service.js` into `generation.service.js`)
3. Mohit — Frontend merges `feat/frontend-templates` -> `main`
4. Member 4 merges `feat/auth-editor-admin` -> `main` (connects `<TemplateRenderer />` and `<DownloadResumeButton />` in `/app/editor`)
5. Final Integration Commit on `main`: `chore(release): integrate all modules, verify seed data, and finalize docs`

Environment Variables:
- `server/.env`:
  PORT=5000
  NODE_ENV=development
  CLIENT_URL=http://localhost:3000
  MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/gitfolio
  JWT_SECRET=replace_with_a_strong_64_char_random_secret
  JWT_EXPIRES_IN=7d
  GITHUB_APP_TOKEN=ghp_your_github_personal_access_token
  GEMINI_API_KEY=AIzaSy_your_gemini_api_key
  GEMINI_MODEL=gemini-2.5-flash

- `client/.env.local`:
  NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
  NEXT_PUBLIC_APP_URL=http://localhost:3000

Set `GITHUB_APP_TOKEN` in `server/.env` to a GitHub access token to avoid the low unauthenticated API quota, then restart the backend. Preview repository snapshots are cached for 24 hours; when a cached snapshot exists, previews can still render during a temporary rate limit.

Run Locally & Demo Seed Accounts:
1. Backend: `cd server && npm install && npm run seed && npm run dev`
2. Frontend: `cd client && npm install && npm run dev`
3. Seeded Accounts:
   - Admin: `admin@demo.com` / `Admin@123` (/admin)
   - Creator 1 (Minimal): `creator1@demo.com` / `Demo@123` (/u/demo-minimal)
   - Creator 2 (Bento): `creator2@demo.com` / `Demo@123` (/u/demo-bento)
   - Creator 3 (Terminal): `creator3@demo.com` / `Demo@123` (/u/demo-terminal)
