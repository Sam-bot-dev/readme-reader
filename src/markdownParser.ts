import MarkdownIt from 'markdown-it';

export interface TocItem {
  level: number;
  title: string;
  anchor: string;
}

export interface ExtractedCommand {
  command: string;
  language: string;
}

export interface ExtractedLink {
  title: string;
  url: string;
  isBadge: boolean;
}

export interface ParsedMarkdownResult {
  html: string;
  toc: TocItem[];
  commands: ExtractedCommand[];
  links: ExtractedLink[];
  wordCount: number;
  characterCount: number;
  codeBlockCount: number;
  headingCount: number;
  readingTimeMinutes: number;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseMarkdown(rawMarkdown: string): ParsedMarkdownResult {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
  });

  const toc: TocItem[] = [];
  const commands: ExtractedCommand[] = [];
  const links: ExtractedLink[] = [];
  const seenSlugs: Record<string, number> = {};

  // Custom heading renderer to inject anchor IDs and extract TOC
  const defaultHeadingOpen =
    md.renderer.rules.heading_open ||
    function (tokens, idx, options, _env, self) {
      return self.renderToken(tokens, idx, options);
    };

  md.renderer.rules.heading_open = function (tokens, idx, options, env, self) {
    const token = tokens[idx];
    const level = parseInt(token.tag.slice(1), 10);
    const nextToken = tokens[idx + 1];
    const headingText = nextToken && nextToken.children ? nextToken.children.map((c) => c.content).join('') : '';

    let slug = slugify(headingText);
    if (!slug) {
      slug = `heading-${toc.length + 1}`;
    }
    if (seenSlugs[slug]) {
      seenSlugs[slug]++;
      slug = `${slug}-${seenSlugs[slug]}`;
    } else {
      seenSlugs[slug] = 1;
    }

    if (level <= 4 && headingText) {
      toc.push({ level, title: headingText, anchor: slug });
    }

    token.attrSet('id', slug);
    token.attrJoin('class', 'reader-heading');
    return defaultHeadingOpen(tokens, idx, options, env, self);
  };

  // Custom fence renderer to inject Run & Copy buttons
  const defaultFence =
    md.renderer.rules.fence ||
    function (tokens, idx, options, _env, self) {
      return self.renderToken(tokens, idx, options);
    };

  md.renderer.rules.fence = function (tokens, idx, options, env, self) {
    const token = tokens[idx];
    const lang = (token.info || '').trim().toLowerCase();
    const code = token.content;

    const isRunnable =
      ['sh', 'bash', 'zsh', 'shell', 'terminal', 'cmd', 'powershell'].includes(lang) ||
      code.trim().startsWith('npm ') ||
      code.trim().startsWith('npx ') ||
      code.trim().startsWith('yarn ') ||
      code.trim().startsWith('pnpm ') ||
      code.trim().startsWith('git ') ||
      code.trim().startsWith('pip ') ||
      code.trim().startsWith('cargo ') ||
      code.trim().startsWith('brew ') ||
      code.trim().startsWith('docker ');

    if (isRunnable) {
      commands.push({
        command: code.trim(),
        language: lang || 'shell',
      });
    }

    const escapedCode = md.utils.escapeHtml(code);
    const escapedAttr = md.utils.escapeHtml(code.trim());

    return `
      <div class="code-block-container" data-lang="${lang || 'text'}">
        <div class="code-header">
          <span class="code-lang-tag">${lang ? lang.toUpperCase() : 'TEXT'}</span>
          <div class="code-actions">
            ${
              isRunnable
                ? `<button class="btn-run-code" title="Run in Terminal" data-code="${escapedAttr}">
                     <span class="icon">▶</span> Run
                   </button>`
                : ''
            }
            <button class="btn-copy-code" title="Copy code" data-code="${escapedAttr}">
              <span class="icon">📋</span> Copy
            </button>
          </div>
        </div>
        <pre class="reader-pre"><code class="reader-code language-${lang}">${escapedCode}</code></pre>
      </div>
    `;
  };

  // Extract links and badges
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  let match;
  while ((match = linkRegex.exec(rawMarkdown)) !== null) {
    const title = match[1].trim();
    const url = match[2].trim();
    const isBadge = title.includes('![') || url.includes('img.shields.io') || url.includes('badge');
    if (!url.startsWith('#') && !links.some((l) => l.url === url)) {
      links.push({
        title: title.replace(/!\[[^\]]*\]\([^)]*\)/g, '').trim() || url,
        url,
        isBadge,
      });
    }
  }

  // Pre-process GitHub alerts like > [!NOTE], > [!TIP], > [!WARNING]
  let processedMarkdown = rawMarkdown
    .replace(/^>\s*\[!NOTE\]/gim, '> <span class="alert-tag alert-note">ℹ️ NOTE</span>')
    .replace(/^>\s*\[!TIP\]/gim, '> <span class="alert-tag alert-tip">💡 TIP</span>')
    .replace(/^>\s*\[!IMPORTANT\]/gim, '> <span class="alert-tag alert-important">❗ IMPORTANT</span>')
    .replace(/^>\s*\[!WARNING\]/gim, '> <span class="alert-tag alert-warning">⚠️ WARNING</span>')
    .replace(/^>\s*\[!CAUTION\]/gim, '> <span class="alert-tag alert-caution">🛑 CAUTION</span>');

  const html = md.render(processedMarkdown);

  // Calculate words, characters, and read time
  const cleanText = rawMarkdown.replace(/[#*`_\[\]()!<>|]/g, ' ');
  const words = cleanText.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const characterCount = rawMarkdown.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const codeBlockCount = (rawMarkdown.match(/```/g) || []).length / 2;

  return {
    html,
    toc,
    commands,
    links: links.slice(0, 50),
    wordCount,
    characterCount,
    codeBlockCount: Math.floor(codeBlockCount),
    headingCount: toc.length,
    readingTimeMinutes,
  };
}
