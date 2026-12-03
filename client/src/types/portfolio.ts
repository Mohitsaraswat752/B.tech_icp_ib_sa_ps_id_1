export type PortfolioStatus =
  | 'DRAFT'
  | 'GENERATING'
  | 'READY'
  | 'FAILED'
  | 'PUBLISHED'
  | 'TAKEN_DOWN';

export type TemplateId = 'minimal' | 'bento' | 'terminal';

export interface EditableText {
  value: string;
  isEdited: boolean;
}

export interface PortfolioProfile {
  username?: string;
  name?: string;
  bio?: string;
  avatarUrl?: string;
  location?: string;
  blog?: string;
  followers?: number;
  publicRepos?: number;
}

export interface PortfolioProject {
  repoId?: number;
  title: string;
  description: EditableText | string;
  tags: string[];
  liveUrl?: string;
  repoUrl?: string;
  visible: boolean;
  order?: number;
  score?: number;
  isMissing?: boolean;
}

export type PortfolioSectionItem = Record<string, unknown> | string;

export interface PortfolioSection {
  type: string;
  title?: string;
  items: PortfolioSectionItem[];
}

export interface PortfolioTheme {
  accent?: string;
  mode?: 'light' | 'dark' | string;
  fontPair?: string;
}

export type LanguageBreakdown = Record<string, number>;

export interface ContributionDay {
  date: string;
  contributionCount: number;
  color?: string;
}

export interface ContributionWeek {
  contributionDays: ContributionDay[];
}

export interface PortfolioContributions {
  totalContributions?: number;
  weeks?: ContributionWeek[];
}

export interface PortfolioData {
  _id?: string;
  username?: string;
  slug?: string;
  status?: PortfolioStatus;
  profile?: PortfolioProfile;
  headline: EditableText | string;
  bio: EditableText | string;
  projects: PortfolioProject[];
  languages?: LanguageBreakdown;
  contributions?: PortfolioContributions;
  sections: PortfolioSection[];
  templateId?: TemplateId | string;
  theme?: PortfolioTheme;
  lastSyncedAt?: string | Date | null;
}

export interface ApiErrorPayload {
  code?: string;
  message?: string;
  details?: {
    retryAfterSeconds?: number;
    [key: string]: unknown;
  } | null;
}

export interface PreviewResponseData extends PortfolioData {
  username: string;
  githubCalls?: number;
  cacheHits?: number;
  warnings?: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiErrorPayload;
}
