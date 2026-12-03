# Engineering Prompts Log

## 1. Mohit — Frontend (Templates, Landing, Preview & Public SSR)
- **Prompt:** Built shared `PortfolioData` TypeScript types (`/client/src/types/portfolio.ts`), Recharts `LanguageDonut` chart, 3 responsive portfolio templates (`MinimalTemplate`, `BentoTemplate`, `TerminalTemplate`) with `DOMPurify` XSS sanitization, Landing page (`/`), live unsaved Preview (`/preview/[username]`), and SSR public route (`/u/[slug]`) with `generateMetadata` Open Graph tags.
- **Result:** Created all frontend template, chart, landing, preview, and public SSR files cleanly without modifying backend or editor modules.

## 2. Backend Core & GitHub Gateway (`@nitinkumar2911`)
- **Prompt:** Built Mongoose schemas (`User`, `Snapshot` with 24h TTL, `Portfolio`, `Generation`, `ApiQuota`), single-door Octokit GitHub gateway with ETag caching, SSE live generation stream, and non-destructive Sync merge preserving `isEdited` fields.
- **Result:** Implemented `/server/src/models/`, `/server/src/services/github.service.js`, `generation.service.js`, and `sync.service.js`.

## 3. AI, Scoring & ATS Resume PDF (`@OM-SINGH-81`)
- **Prompt:** Built deterministic repository scoring (`score.service.js`), Gemini Flash JSON bio/description generator with Zod validation and fallbacks (`ai.service.js`), database seed script (`seed.js`), and single-page ATS resume PDF component (`ResumePDF.tsx`).
- **Result:** Implemented scoring, AI pipeline, seed data, and client-side PDF generation.

## 4. Auth, Live Editor & Admin (`@shiva-shankar77`)
- **Prompt:** Built JWT authentication and RBAC middleware, live SSE generation progress checklist (`/app/generate`), split-pane editor with `@dnd-kit/sortable` reordering and theme controls (`/app/editor`), and Admin quota/takedown dashboard (`/admin`).
- **Result:** Implemented auth routes, admin endpoints, and full creator workspace UI.
