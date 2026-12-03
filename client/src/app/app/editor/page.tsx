'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Eye,
  FolderGit2,
  Loader2,
  Monitor,
  Palette,
  Settings,
  SlidersHorizontal,
  Smartphone,
  User,
} from 'lucide-react';
import TemplateRenderer from '@/components/templates/TemplateRenderer';
import { apiFetch, ApiClientError, getAuthToken } from '../_lib/api';
import type { AuthUser, Portfolio } from '../_lib/types';
import { EditorTopBar } from './_components/EditorTopBar';
import { ProfileTab } from './_components/ProfileTab';
import { ProjectsTab } from './_components/ProjectsTab';
import { ThemeTab } from './_components/ThemeTab';
import { SettingsTab } from './_components/SettingsTab';

type EditorTab = 'profile' | 'projects' | 'theme' | 'settings';
type MobilePane = 'controls' | 'preview';
type PreviewViewport = 'desktop' | 'mobile';

export default function EditorPage() {
  const router = useRouter();

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  const [activeTab, setActiveTab] = useState<EditorTab>('profile');
  const [mobilePane, setMobilePane] = useState<MobilePane>('controls');
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      router.replace('/login');
      return;
    }

    let cancelled = false;
    async function loadData() {
      try {
        const [meRes, portfolioRes] = await Promise.all([
          apiFetch<{ user?: AuthUser; data?: { user: AuthUser } }>(
            '/api/v1/auth/me'
          ),
          apiFetch<{ data?: Portfolio }>('/api/v1/portfolios/me'),
        ]);

        if (cancelled) return;

        const me = meRes.user || meRes.data?.user || null;
        setCurrentUser(me);

        const loadedPortfolio = portfolioRes.data;
        if (!loadedPortfolio) {
          router.replace('/app/generate');
          return;
        }

        setPortfolio(loadedPortfolio);
        setSavedSnapshot(JSON.stringify(loadedPortfolio));
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.status === 404) {
          router.replace('/app/generate');
          return;
        }
        setLoadError(
          err instanceof Error ? err.message : 'Failed to load portfolio'
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const isDirty = portfolio !== null && JSON.stringify(portfolio) !== savedSnapshot;

  if (isLoading) {
    return (
      <div className="h-screen bg-[#0B0D12] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-[#A3E635]" />
          <p className="text-sm text-[#94A3B8]">Loading portfolio workspace...</p>
        </div>
      </div>
    );
  }

  if (loadError || !portfolio) {
    return (
      <div className="h-screen bg-[#0B0D12] text-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-red-500/30 bg-[#151922] p-6 text-center space-y-4">
          <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
          <p className="text-sm text-[#94A3B8]">
            {loadError || 'No portfolio found for this account.'}
          </p>
          <button
            type="button"
            onClick={() => router.push('/app/generate')}
            className="rounded-xl bg-[#A3E635] px-4 py-2 text-sm font-semibold text-[#0B0D12]"
          >
            Generate Portfolio
          </button>
        </div>
      </div>
    );
  }

  const tabs: { id: EditorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: 'Profile', icon: <User className="h-3.5 w-3.5" /> },
    {
      id: 'projects',
      label: 'Projects',
      icon: <FolderGit2 className="h-3.5 w-3.5" />,
    },
    { id: 'theme', label: 'Theme', icon: <Palette className="h-3.5 w-3.5" /> },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <div className="h-screen overflow-hidden bg-[#0B0D12] text-[#F8FAFC] flex flex-col">
      <EditorTopBar
        portfolio={portfolio}
        isDirty={isDirty}
        isSaving={false}
        isSyncing={false}
        isTogglingPublish={false}
        isAdmin={currentUser?.role === 'ADMIN'}
        onSave={() => {}}
        onSyncClick={() => {}}
        onTogglePublish={() => {}}
      />

      {/* Mobile Pane Switcher */}
      <div className="lg:hidden border-b border-[#232936] bg-[#151922] px-4 py-2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMobilePane('controls')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition ${
            mobilePane === 'controls'
              ? 'bg-[#A3E635] text-[#0B0D12]'
              : 'bg-[#0B0D12] text-[#94A3B8]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Editor</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition ${
            mobilePane === 'preview'
              ? 'bg-[#A3E635] text-[#0B0D12]'
              : 'bg-[#0B0D12] text-[#94A3B8]'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Live Preview</span>
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Left Controls Pane (42%) */}
        <section
          aria-label="Portfolio Controls"
          className={`${
            mobilePane === 'controls' ? 'flex' : 'hidden'
          } lg:flex lg:w-[42%] flex-col min-h-0 border-r border-[#232936] bg-[#0B0D12]`}
        >
          <div className="shrink-0 border-b border-[#232936] bg-[#151922]/60 px-4 pt-3 flex items-center gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border-b-2 transition whitespace-nowrap ${
                    active
                      ? 'border-[#A3E635] text-[#A3E635]'
                      : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {activeTab === 'profile' && (
              <ProfileTab portfolio={portfolio} onChange={(fn) => setPortfolio((prev) => (prev ? fn(prev) : prev))} />
            )}
            {activeTab === 'projects' && (
              <ProjectsTab portfolio={portfolio} onChange={(fn) => setPortfolio((prev) => (prev ? fn(prev) : prev))} />
            )}
            {activeTab === 'theme' && (
              <ThemeTab portfolio={portfolio} onChange={(fn) => setPortfolio((prev) => (prev ? fn(prev) : prev))} />
            )}
            {activeTab === 'settings' && (
              <SettingsTab portfolio={portfolio} onChange={(fn) => setPortfolio((prev) => (prev ? fn(prev) : prev))} />
            )}
          </div>
        </section>

        {/* Right Live Preview Pane (58%) */}
        <section
          aria-label="Live Portfolio Preview"
          className={`${
            mobilePane === 'preview' ? 'flex' : 'hidden'
          } lg:flex lg:w-[58%] flex-col min-h-0 bg-[#0B0D12]`}
        >
          <div className="h-11 shrink-0 border-b border-[#232936] bg-[#151922]/50 px-4 flex items-center justify-between">
            <span className="text-xs font-medium text-[#94A3B8]">
              Live Preview ·{' '}
              <span className="text-[#F8FAFC] capitalize">
                {portfolio.templateId || 'minimal'}
              </span>
            </span>

            <div className="inline-flex items-center rounded-lg border border-[#232936] bg-[#0B0D12] p-0.5">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                aria-label="Desktop preview"
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  viewport === 'desktop'
                    ? 'bg-[#151922] text-[#A3E635]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                aria-label="Mobile preview"
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  viewport === 'mobile'
                    ? 'bg-[#151922] text-[#A3E635]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#07090D]">
            <div
              className={`mx-auto transition-all duration-200 ${
                viewport === 'mobile'
                  ? 'w-[390px] max-w-full rounded-[28px] border-4 border-[#232936] shadow-2xl overflow-hidden bg-[#0B0D12]'
                  : 'w-full rounded-xl border border-[#232936] overflow-hidden bg-[#0B0D12]'
              }`}
            >
              <TemplateRenderer portfolio={portfolio} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
