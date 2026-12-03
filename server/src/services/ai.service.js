import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROMPT_PATH = path.resolve(__dirname, '../../prompts/describe-portfolio.md');

const DEFAULT_SYSTEM_PROMPT = [
  'You are a technical career strategist and developer portfolio editor.',
  'Return strictly valid JSON with keys: headline, bio, and projects.',
  'Each project item must include repoId (number), description (<= 220 chars), and tags (1 to 5 strings).',
  'Ground every statement in the provided GitHub profile and repository READMEs.',
].join('\n');

let cachedSystemPrompt = null;

/**
 * Load and cache the portfolio copywriting system prompt from disk.
 * Falls back to a concise inline prompt if the markdown file cannot be read.
 * @returns {Promise<string>}
 */
export async function loadSystemPrompt() {
  if (cachedSystemPrompt) {
    return cachedSystemPrompt;
  }

  try {
    const content = await readFile(PROMPT_PATH, 'utf8');
    const trimmed = content.trim();
    if (trimmed) {
      cachedSystemPrompt = trimmed;
      return cachedSystemPrompt;
    }
  } catch {
    // Use inline fallback prompt when prompt file is unavailable.
  }

  cachedSystemPrompt = DEFAULT_SYSTEM_PROMPT;
  return cachedSystemPrompt;
}

const MAX_PROJECT_DESC_LENGTH = 220;
const MIN_PROJECT_TAGS = 1;
const MAX_PROJECT_TAGS = 5;

export const projectCopySchema = z.object({
  repoId: z.coerce.number().int(),
  description: z
    .string()
    .trim()
    .min(1, 'Project description cannot be empty')
    .max(
      MAX_PROJECT_DESC_LENGTH,
      `Project description must be at most ${MAX_PROJECT_DESC_LENGTH} characters`
    ),
  tags: z
    .array(z.string().trim().min(1))
    .min(MIN_PROJECT_TAGS, 'Each project requires at least 1 tag')
    .max(MAX_PROJECT_TAGS, 'Each project can have at most 5 tags'),
});

export const portfolioCopySchema = z.object({
  bio: z.string().trim(),
  headline: z.string().trim().min(1, 'Headline cannot be empty'),
  projects: z.array(projectCopySchema),
});

// Note: gemini-2.5-flash is deprecated; default to gemini-3.8-flash per current Gemini SDK guidance.
const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

let cachedClient = null;
let cachedApiKey = null;

/**
 * Resolve Gemini API key from environment and return a cached GoogleGenAI client.
 * Returns null when no API key is configured so callers can use deterministic fallback copy.
 * @returns {GoogleGenAI | null}
 */
function getGenAIClient() {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    ''
  ).trim();

  if (!apiKey) {
    return null;
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedClient = new GoogleGenAI({ apiKey });
  }

  return cachedClient;
}

function resolveModelName() {
  const configured = (process.env.GEMINI_MODEL || '').trim();
  return configured || DEFAULT_GEMINI_MODEL;
}

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: {
      type: Type.STRING,
      description: 'Concise engineering headline for the developer.',
    },
    bio: {
      type: Type.STRING,
      description: '2-3 sentence developer bio grounded in the repositories.',
    },
    projects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          repoId: {
            type: Type.INTEGER,
            description: 'Exact numeric GitHub repository ID from input.',
          },
          description: {
            type: Type.STRING,
            description: 'Concise project description (at most 220 characters).',
          },
          tags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '1 to 5 technical tags for the project.',
          },
        },
        required: ['repoId', 'description', 'tags'],
        propertyOrdering: ['repoId', 'description', 'tags'],
      },
    },
  },
  required: ['headline', 'bio', 'projects'],
  propertyOrdering: ['headline', 'bio', 'projects'],
};

/**
 * Normalize arguments from either:
 * - generatePortfolioCopy(profile, candidateReposWithReadmes)
 * - generatePortfolioCopy({ profile, repos, languages }) (used by generation.service.js)
 * @param {object} profileOrInput
 * @param {Array<object>} [candidateReposWithReadmes]
 * @returns {{ profile: object, repos: Array<object>, languages: Record<string, number> }}
 */
function normalizeGenerationInput(profileOrInput, candidateReposWithReadmes) {
  if (
    candidateReposWithReadmes === undefined &&
    profileOrInput &&
    typeof profileOrInput === 'object' &&
    ('profile' in profileOrInput || 'repos' in profileOrInput)
  ) {
    return {
      profile: profileOrInput.profile || {},
      repos: Array.isArray(profileOrInput.repos) ? profileOrInput.repos : [],
      languages:
        profileOrInput.languages && typeof profileOrInput.languages === 'object'
          ? profileOrInput.languages
          : {},
    };
  }

  return {
    profile: profileOrInput && typeof profileOrInput === 'object' ? profileOrInput : {},
    repos: Array.isArray(candidateReposWithReadmes) ? candidateReposWithReadmes : [],
    languages: {},
  };
}

const MAX_README_SNIPPET_CHARS = 1800;

/**
 * Serialize profile, language breakdown, and candidate repositories into a structured JSON user prompt.
 * @param {{ profile: object, repos: Array<object>, languages: Record<string, number> }} input
 * @returns {string}
 */
function buildUserPrompt({ profile, repos, languages }) {
  const payload = {
    profile: {
      name: profile?.name || '',
      username: profile?.username || profile?.login || '',
      bio: profile?.bio || '',
      location: profile?.location || '',
      blog: profile?.blog || '',
      followers: profile?.followers ?? 0,
      publicRepos: profile?.publicRepos ?? 0,
    },
    languages,
    repositories: repos.map((repo) => ({
      repoId: Number(repo.id ?? repo.repoId),
      name: repo.name || '',
      description: repo.description || '',
      language: repo.language || null,
      topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 8) : [],
      stars: repo.stars ?? 0,
      homepage: repo.homepage || '',
      readmeExcerpt:
        typeof repo.readmeExcerpt === 'string'
          ? repo.readmeExcerpt.slice(0, MAX_README_SNIPPET_CHARS)
          : '',
    })),
  };

  return [
    'Generate developer portfolio copy as JSON for the following GitHub profile and repositories.',
    'Keep every project description <= 220 characters and provide 1 to 5 tags per project.',
    '',
    JSON.stringify(payload, null, 2),
  ].join('\n');
}

/**
 * Parse raw JSON string from Gemini and strictly validate against portfolioCopySchema.
 * @param {string} rawText
 * @returns {{ bio: string, headline: string, projects: Array<{ repoId: number, description: string, tags: string[] }> }}
 */
export function parseAndValidatePortfolioCopy(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Empty response from Gemini API');
  }

  const trimmed = rawText.trim();
  const parsedJson = JSON.parse(trimmed);
  return portfolioCopySchema.parse(parsedJson);
}

/**
 * Execute a single Gemini generateContent call requesting application/json output.
 * @param {GoogleGenAI} client
 * @param {string} systemInstruction
 * @param {string} contents
 */
async function requestPortfolioCopyFromGemini(client, systemInstruction, contents) {
  const response = await client.models.generateContent({
    model: resolveModelName(),
    contents,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseJsonSchema: GEMINI_RESPONSE_SCHEMA,
      temperature: 0.4,
    },
  });

  return parseAndValidatePortfolioCopy(response?.text);
}

function truncateAtBoundary(text, maxLength) {
  const clean = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
  if (!clean) {
    return '';
  }
  if (clean.length <= maxLength) {
    return clean;
  }
  const slice = clean.slice(0, maxLength - 3);
  const lastSpace = slice.lastIndexOf(' ');
  const base = lastSpace > Math.floor(maxLength * 0.5) ? slice.slice(0, lastSpace) : slice;
  return `${base.trim()}...`;
}

function extractFallbackTags(repo) {
  const rawTags = [];
  if (repo?.language && typeof repo.language === 'string') {
    rawTags.push(repo.language.trim());
  }
  if (Array.isArray(repo?.topics)) {
    for (const topic of repo.topics) {
      if (typeof topic === 'string' && topic.trim()) {
        rawTags.push(topic.trim());
      }
    }
  }

  const deduped = [...new Set(rawTags.filter(Boolean))].slice(0, MAX_PROJECT_TAGS);
  return deduped.length > 0 ? deduped : ['Software'];
}

/**
 * Construct clean, Zod-compliant fallback portfolio copy directly from GitHub profile and repo metadata.
 * Ensures generation never crashes even if Gemini API fails twice or no API key is configured.
 * @param {object} profile
 * @param {Array<object>} repos
 * @param {Record<string, number>} [languages={}]
 * @returns {{ bio: string, headline: string, projects: Array<{ repoId: number, description: string, tags: string[] }> }}
 */
export function buildFallbackPortfolioCopy(profile = {}, repos = [], languages = {}) {
  const displayName =
    (typeof profile?.name === 'string' && profile.name.trim()) ||
    (typeof profile?.username === 'string' && profile.username.trim()) ||
    (typeof profile?.login === 'string' && profile.login.trim()) ||
    'Software Developer';

  const topLangs = Object.entries(languages || {})
    .filter(([, count]) => typeof count === 'number' && count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([lang]) => lang);

  const headline =
    topLangs.length > 0
      ? `${displayName} — ${topLangs.join(' & ')} Engineer`
      : `${displayName} — Software Engineer`;

  const rawBio = typeof profile?.bio === 'string' ? profile.bio.trim() : '';
  const bio =
    rawBio ||
    (topLangs.length > 0
      ? `Software engineer building open-source tools and applications with ${topLangs.join(', ')}.`
      : 'Software engineer building open-source projects and developer tools.');

  const projects = (Array.isArray(repos) ? repos : []).map((repo) => {
    const repoId = Number(repo?.id ?? repo?.repoId ?? 0);
    const rawDesc =
      typeof repo?.description === 'string' && repo.description.trim()
        ? repo.description.trim()
        : `${repo?.name || 'Project'} — open-source ${repo?.language || 'software'} repository.`;

    return {
      repoId: Number.isFinite(repoId) ? repoId : 0,
      description: truncateAtBoundary(rawDesc, MAX_PROJECT_DESC_LENGTH),
      tags: extractFallbackTags(repo),
    };
  });

  return {
    bio,
    headline,
    projects,
  };
}

/**
 * Generate portfolio headline, bio, and project copy using Gemini with strict Zod validation.
 * Retries once on invalid JSON, schema violation, or API error; on second failure,
 * returns clean fallback text derived from profile.bio and repo.description.
 *
 * @param {object} profileOrInput
 * @param {Array<object>} [candidateReposWithReadmes]
 * @returns {Promise<{ bio: string, headline: string, projects: Array<{ repoId: number, description: string, tags: string[] }> }>}
 */
export async function generatePortfolioCopy(
  profileOrInput,
  candidateReposWithReadmes
) {
  const { profile, repos, languages } = normalizeGenerationInput(
    profileOrInput,
    candidateReposWithReadmes
  );

  const client = getGenAIClient();
  if (!client || repos.length === 0) {
    return buildFallbackPortfolioCopy(profile, repos, languages);
  }

  const systemInstruction = await loadSystemPrompt();
  const userPrompt = buildUserPrompt({ profile, repos, languages });
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const promptForAttempt =
        attempt === 1
          ? userPrompt
          : `${userPrompt}\n\nIMPORTANT: Your previous response failed strict JSON/schema validation. Return valid JSON only with each project description <= 220 characters and 1 to 5 tags.`;

      return await requestPortfolioCopyFromGemini(
        client,
        systemInstruction,
        promptForAttempt
      );
    } catch (err) {
      if (attempt === maxAttempts) {
        return buildFallbackPortfolioCopy(profile, repos, languages);
      }
    }
  }

  return buildFallbackPortfolioCopy(profile, repos, languages);
}

export default {
  loadSystemPrompt,
  projectCopySchema,
  portfolioCopySchema,
  parseAndValidatePortfolioCopy,
  buildFallbackPortfolioCopy,
  generatePortfolioCopy,
};
