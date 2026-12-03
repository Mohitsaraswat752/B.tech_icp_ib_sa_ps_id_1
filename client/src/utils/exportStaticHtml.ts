import {
  extractEditableText,
  formatLanguageVolume,
  formatSyncDate,
  getLanguageEntries,
  getNormalizedSections,
  getPortfolioIdentity,
  getSocialLinks,
  getVisibleProjects,
  resolveAccentColor,
  sanitizeText,
  sanitizeUrl,
} from '@/components/templates/utils';
import type { PortfolioData, TemplateId } from '@/types/portfolio';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveTemplate(raw?: string): TemplateId {
  const normalized = (raw || '').trim().toLowerCase();
  if (normalized === 'bento') return 'bento';
  if (normalized === 'terminal') return 'terminal';
  return 'minimal';
}

/**
 * Generate a self-contained, responsive single-file HTML portfolio document
 * matching the selected template and theme accent color.
 */
export function buildPortfolioStaticHtml(data: PortfolioData): string {
  const template = resolveTemplate(data.templateId);
  const defaultAccent = template === 'terminal' ? '#A3E635' : '#4F46E5';
  const accent = resolveAccentColor(data.theme?.accent, defaultAccent);

  const identity = getPortfolioIdentity(data);
  const socialLinks = getSocialLinks(identity.socials);
  const projects = getVisibleProjects(data.projects);
  const languages = getLanguageEntries(data.languages, 6);
  const isByteScale = languages.some((lang) => lang.count >= 1024);
  const sections = getNormalizedSections(data.sections);
  const syncedLabel = formatSyncDate(data.lastSyncedAt);

  const isLight = template === 'minimal';
  const isTerminal = template === 'terminal';
  const bg = isLight ? '#FAFAFA' : isTerminal ? '#07090D' : '#0B0D12';
  const cardBg = isLight ? '#FFFFFF' : isTerminal ? '#0D1117' : '#151922';
  const textPrimary = isLight ? '#111827' : '#F8FAFC';
  const textMuted = isLight ? '#4B5563' : '#CBD5E1';
  const borderColor = isLight ? '#E5E7EB' : 'rgba(255,255,255,0.12)';
  const fontStack = isTerminal
    ? 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
    : 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const headingFont = isLight
    ? 'Georgia, Cambria, "Times New Roman", Times, serif'
    : fontStack;

  const titleText = escapeHtml(
    identity.seo.title || `${identity.displayName} — ${identity.headline}`
  );
  const descriptionText = escapeHtml(
    identity.seo.description || identity.bio || 'Developer Portfolio'
  );

  const projectCardsHtml = projects
    .map((project, idx) => {
      const title = escapeHtml(sanitizeText(project.title) || `Project ${idx + 1}`);
      const desc = escapeHtml(
        extractEditableText(project.description, 'Public GitHub repository.')
      );
      const tags = (Array.isArray(project.tags) ? project.tags : [])
        .map((t) => sanitizeText(t))
        .filter(Boolean)
        .slice(0, 5)
        .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
        .join('');
      const repoUrl = sanitizeUrl(project.repoUrl);
      const liveUrl = sanitizeUrl(project.liveUrl);
      const links = [
        repoUrl
          ? `<a class="btn-secondary" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">${isTerminal ? '[SRC]' : 'Source Code'}</a>`
          : '',
        liveUrl
          ? `<a class="btn-primary" href="${escapeHtml(liveUrl)}" target="_blank" rel="noopener noreferrer">${isTerminal ? '[LIVE]' : 'Live Demo'}</a>`
          : '',
      ]
        .filter(Boolean)
        .join('');

      return `
        <article class="card project-card">
          <div>
            <h3>${isTerminal ? `<span class="accent">&gt;</span> ` : ''}${title}</h3>
            <p class="muted">${desc}</p>
            ${tags ? `<div class="tags">${tags}</div>` : ''}
          </div>
          ${links ? `<div class="card-actions">${links}</div>` : ''}
        </article>`;
    })
    .join('\n');

  const languagesHtml =
    languages.length > 0
      ? `
      <section class="section">
        <h2>${isTerminal ? '$ cloc --summary' : 'Languages'}</h2>
        <div class="card lang-grid">
          ${languages
            .map(
              (lang) => `
            <div class="lang-row">
              <div class="lang-meta">
                <span>${escapeHtml(lang.name)}</span>
                <span class="muted">${escapeHtml(formatLanguageVolume(lang.count, isByteScale))} (${lang.percentage}%)</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill" style="width:${Math.max(4, lang.percentage)}%"></div>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </section>`
      : '';

  const sectionsHtml = sections
    .map(
      (section) => `
      <section class="section">
        <h2>${isTerminal ? `$ cat ./${escapeHtml(section.title.toLowerCase().replace(/\s+/g, '_'))}.txt` : escapeHtml(section.title)}</h2>
        <div class="grid">
          ${section.items
            .map(
              (item) => `
            <div class="card">
              ${
                item.url
                  ? `<a class="link-title" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label)}</a>`
                  : `<strong>${escapeHtml(item.label)}</strong>`
              }
              ${item.detail ? `<p class="muted">${escapeHtml(item.detail)}</p>` : ''}
            </div>`
            )
            .join('')}
        </div>
      </section>`
    )
    .join('\n');

  const socialHtml = socialLinks
    .map(
      (link) =>
        `<a class="pill" href="${escapeHtml(link.href)}"${
          link.isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''
        }>${escapeHtml(isTerminal ? link.cliLabel : link.label)}</a>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="${descriptionText}" />
  <title>${titleText}</title>
  <style>
    :root { --accent: ${accent}; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: ${bg};
      color: ${textPrimary};
      font-family: ${fontStack};
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    .top-bar { height: 4px; background: var(--accent); width: 100%; }
    .container { max-width: 1040px; margin: 0 auto; padding: 40px 20px 64px; }
    .card {
      background: ${cardBg};
      border: 1px solid ${borderColor};
      border-radius: 16px;
      padding: 24px;
    }
    .hero { margin-bottom: 32px; }
    .eyebrow {
      color: var(--accent);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      margin: 0 0 8px;
    }
    h1, h2, h3 { font-family: ${headingFont}; margin: 0; line-height: 1.2; }
    h1 { font-size: clamp(1.85rem, 4vw, 3rem); margin-bottom: 14px; }
    h2 { font-size: 1.25rem; margin-bottom: 16px; }
    h3 { font-size: 1.1rem; margin-bottom: 10px; }
    .muted { color: ${textMuted}; font-size: 0.94rem; margin: 0; }
    .accent { color: var(--accent); }
    .meta-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
    .pill, .tag {
      display: inline-flex;
      align-items: center;
      border: 1px solid ${borderColor};
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 12px;
      color: ${textPrimary};
      text-decoration: none;
    }
    .pill:hover { border-color: var(--accent); }
    .section { margin-top: 36px; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 16px;
    }
    .project-card { display: flex; flex-direction: column; justify-content: space-between; gap: 16px; }
    .tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
    .card-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      padding-top: 14px;
      border-top: 1px solid ${borderColor};
    }
    .btn-primary, .btn-secondary {
      display: inline-block;
      border-radius: 10px;
      padding: 7px 14px;
      font-size: 12px;
      font-weight: 600;
      text-decoration: none;
    }
    .btn-primary { background: var(--accent); color: ${isTerminal || accent.toUpperCase() === '#A3E635' ? '#0B0D12' : '#FFFFFF'}; }
    .btn-secondary { border: 1px solid ${borderColor}; color: ${textPrimary}; }
    .lang-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
    .lang-meta { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 6px; }
    .bar-track { height: 7px; border-radius: 999px; background: ${borderColor}; overflow: hidden; }
    .bar-fill { height: 100%; background: var(--accent); border-radius: 999px; }
    .link-title { color: var(--accent); font-weight: 600; text-decoration: underline; }
    footer {
      margin-top: 48px;
      padding-top: 20px;
      border-top: 1px solid ${borderColor};
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      color: ${textMuted};
    }
  </style>
</head>
<body>
  <div class="top-bar"></div>
  <main class="container">
    <header class="card hero">
      <p class="eyebrow">${isTerminal ? '$ whoami' : escapeHtml(identity.username ? `@${identity.username}` : 'Portfolio')}</p>
      <h1>${escapeHtml(identity.headline)}</h1>
      ${identity.bio ? `<p class="muted">${escapeHtml(identity.bio)}</p>` : ''}
      <div class="meta-row">
        ${identity.location ? `<span class="pill">${escapeHtml(identity.location)}</span>` : ''}
        ${socialHtml}
      </div>
    </header>

    <section class="section">
      <h2>${isTerminal ? '$ ls -la ./projects' : 'Featured Projects'}</h2>
      ${
        projects.length > 0
          ? `<div class="grid">${projectCardsHtml}</div>`
          : `<div class="card"><p class="muted">No public projects selected for display.</p></div>`
      }
    </section>

    ${languagesHtml}
    ${sectionsHtml}

    <footer>
      <span>Generated from public GitHub data.</span>
      ${syncedLabel ? `<span>Last synced ${escapeHtml(syncedLabel)}</span>` : ''}
    </footer>
  </main>
</body>
</html>`;
}

/**
 * Trigger a browser download of the portfolio as a self-contained `index.html`.
 */
export function downloadPortfolioAsHtml(data: PortfolioData): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  const html = buildPortfolioStaticHtml(data);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'index.html';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
