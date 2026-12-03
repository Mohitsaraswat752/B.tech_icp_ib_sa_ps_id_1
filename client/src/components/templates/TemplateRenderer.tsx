import React from 'react';
import type { PortfolioData, PortfolioTheme, TemplateId } from '@/types/portfolio';
import BentoTemplate from './BentoTemplate';
import MinimalTemplate from './MinimalTemplate';
import TerminalTemplate from './TerminalTemplate';

export interface TemplateRendererProps {
  data?: PortfolioData;
  portfolio?: PortfolioData;
  theme?: PortfolioTheme;
  templateOverride?: TemplateId;
}

function resolveTemplateId(raw?: string): TemplateId {
  const normalized = (raw || '').trim().toLowerCase();
  if (normalized === 'bento') return 'bento';
  if (normalized === 'terminal') return 'terminal';
  return 'minimal';
}

export function TemplateRenderer({
  data,
  portfolio,
  theme,
  templateOverride,
}: TemplateRendererProps) {
  const resolvedData = data ?? portfolio;
  if (!resolvedData) {
    return null;
  }

  const activeTemplate = resolveTemplateId(templateOverride ?? resolvedData.templateId);
  const resolvedTheme = theme ?? resolvedData.theme;

  switch (activeTemplate) {
    case 'bento':
      return <BentoTemplate data={resolvedData} theme={resolvedTheme} />;
    case 'terminal':
      return <TerminalTemplate data={resolvedData} theme={resolvedTheme} />;
    case 'minimal':
    default:
      return <MinimalTemplate data={resolvedData} theme={resolvedTheme} />;
  }
}

export default TemplateRenderer;
