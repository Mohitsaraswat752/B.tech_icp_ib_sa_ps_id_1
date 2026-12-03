import React from 'react';
import type { PortfolioData, TemplateId } from '@/types/portfolio';
import BentoTemplate from './BentoTemplate';
import MinimalTemplate from './MinimalTemplate';
import TerminalTemplate from './TerminalTemplate';

export interface TemplateRendererProps {
  data: PortfolioData;
  templateOverride?: TemplateId;
}

function resolveTemplateId(raw?: string): TemplateId {
  const normalized = (raw || '').trim().toLowerCase();
  if (normalized === 'bento') return 'bento';
  if (normalized === 'terminal') return 'terminal';
  return 'minimal';
}

export function TemplateRenderer({ data, templateOverride }: TemplateRendererProps) {
  const activeTemplate = resolveTemplateId(templateOverride ?? data.templateId);

  switch (activeTemplate) {
    case 'bento':
      return <BentoTemplate data={data} />;
    case 'terminal':
      return <TerminalTemplate data={data} />;
    case 'minimal':
    default:
      return <MinimalTemplate data={data} />;
  }
}

export default TemplateRenderer;
