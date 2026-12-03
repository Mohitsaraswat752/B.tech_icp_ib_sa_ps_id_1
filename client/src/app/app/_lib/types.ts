export type UserRole = 'CREATOR' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  githubUsername: string | null;
  role: UserRole;
  hasPortfolio?: boolean;
  username?: string | null;
  slug?: string | null;
  portfolioStatus?: PortfolioStatus | null;
  isPublished?: boolean;
}

export type PortfolioStatus =
  | 'DRAFT'
  | 'GENERATING'
  | 'READY'
  | 'FAILED'
  | 'PUBLISHED'
  | 'TAKEN_DOWN';

export interface EditableText {
  value: string;
  isEdited: boolean;
}

export interface PortfolioProject {
  repoId: number;
  title: string;
  description: EditableText;
  tags: string[];
  liveUrl?: string;
  repoUrl?: string;
  visible: boolean;
  order: number;
  score?: number;
  isMissing?: boolean;
}

export interface PortfolioSection {
  type: string;
  items: Record<string, unknown>[];
}

export interface PortfolioTheme {
  accent?: string;
  mode?: string;
  fontPair?: string;
}

export interface Portfolio {
  _id?: string;
  id?: string;
  ownerId?: string;
  slug?: string;
  status: PortfolioStatus;
  headline: EditableText;
  bio: EditableText;
  projects: PortfolioProject[];
  sections: PortfolioSection[];
  templateId: 'minimal' | 'bento' | 'terminal' | string;
  theme?: PortfolioTheme;
  snapshotId?: string;
  lastSyncedAt?: string;
  updatedAt?: string;
  createdAt?: string;
}

export interface ProfileExtras {
  location: string;
  socials: {
    github: string;
    linkedin: string;
    twitter: string;
    website: string;
    email: string;
  };
  seo: {
    title: string;
    description: string;
  };
}

export function extractProfileExtras(sections: PortfolioSection[] = []): ProfileExtras {
  const profileSection = sections.find((s) => s.type === 'profile_meta');
  const profileItem = (profileSection?.items?.[0] || {}) as Record<string, unknown>;
  const socialsRaw = (profileItem.socials || {}) as Record<string, unknown>;

  const seoSection = sections.find((s) => s.type === 'seo_meta');
  const seoItem = (seoSection?.items?.[0] || {}) as Record<string, unknown>;

  return {
    location: typeof profileItem.location === 'string' ? profileItem.location : '',
    socials: {
      github: typeof socialsRaw.github === 'string' ? socialsRaw.github : '',
      linkedin: typeof socialsRaw.linkedin === 'string' ? socialsRaw.linkedin : '',
      twitter: typeof socialsRaw.twitter === 'string' ? socialsRaw.twitter : '',
      website: typeof socialsRaw.website === 'string' ? socialsRaw.website : '',
      email: typeof socialsRaw.email === 'string' ? socialsRaw.email : '',
    },
    seo: {
      title: typeof seoItem.title === 'string' ? seoItem.title : '',
      description:
        typeof seoItem.description === 'string' ? seoItem.description : '',
    },
  };
}

export function upsertProfileExtras(
  sections: PortfolioSection[] = [],
  extras: ProfileExtras
): PortfolioSection[] {
  const filtered = sections.filter(
    (s) => s.type !== 'profile_meta' && s.type !== 'seo_meta'
  );

  return [
    ...filtered,
    {
      type: 'profile_meta',
      items: [
        {
          location: extras.location,
          socials: extras.socials,
        },
      ],
    },
    {
      type: 'seo_meta',
      items: [
        {
          title: extras.seo.title,
          description: extras.seo.description,
        },
      ],
    },
  ];
}
