import React from 'react';
import type { PortfolioData, TemplateId } from '@/types/portfolio';
import BentoTemplate from './BentoTemplate';
import MinimalTemplate from './MinimalTemplate';
import TerminalTemplate from './TerminalTemplate';

export interface TemplateRendererProps {
  data?: PortfolioData;
  portfolio?: PortfolioData;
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
  templateOverride,
}: TemplateRendererProps) {
  const resolvedData = data ?? portfolio;
  if (!resolvedData) {
    return null;
  }

  const activeTemplate = resolveTemplateId(templateOverride ?? resolvedData.templateId);

  switch (activeTemplate) {
    case 'bento':
      return <BentoTemplate data={resolvedData} />;
    case 'terminal':
      return <TerminalTemplate data={resolvedData} />;
    case 'minimal':
    default:
      return <MinimalTemplate data={resolvedData} />;
  }
}

export default TemplateRenderer;
