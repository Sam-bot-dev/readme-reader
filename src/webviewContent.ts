import { ParsedMarkdownResult } from './markdownParser';

export interface WebviewOptions {
  fileName: string;
  filePath: string;
  workspaceFiles: string[];
  initialTheme: string;
  initialFontSize: number;
  initialSpeechRate: number;
  initialFontFamily?: string;
  initialLineHeight?: number;
  autoStartSpeech?: boolean;
}

export function getWebviewContent(
  parsed: ParsedMarkdownResult,
  options: WebviewOptions
): string {
  const { fileName, filePath, workspaceFiles, initialTheme, initialFontSize, initialSpeechRate, initialFontFamily, initialLineHeight, autoStartSpeech } = options;
  const fontFamilyCss = initialFontFamily === 'serif' ? 'Georgia, Cambria, "Times New Roman", serif' : initialFontFamily === 'monospace' ? 'var(--font-code)' : '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  const lineHeightVal = initialLineHeight || 1.65;

  const tocHtml = parsed.toc
    .map(
      (item) => `
      <a href="#${item.anchor}" class="toc-link toc-level-${item.level}" data-anchor="${item.anchor}">
        ${escapeHtml(item.title)}
      </a>
    `
    )
    .join('');

  const commandsHtml =
    parsed.commands.length > 0
      ? parsed.commands
          .map(
            (c, idx) => `
            <div class="cmd-item">
              <div class="cmd-top">
                <span class="cmd-badge">${escapeHtml(c.language || 'SH')}</span>
                <button class="btn-run-single" data-code="${escapeHtml(c.command)}">▶ Run in Terminal</button>
              </div>
              <pre><code>${escapeHtml(c.command)}</code></pre>
            </div>
          `
          )
          .join('')
      : '<p class="empty-state">No executable terminal commands discovered in this document.</p>';

  const linksHtml =
    parsed.links.length > 0
      ? parsed.links
          .map(
            (l) => `
            <div class="link-item">
              <a href="${escapeHtml(l.url)}" class="ext-link" title="${escapeHtml(l.url)}">
                <span class="link-icon">${l.isBadge ? '🏷️' : '🔗'}</span>
                <span class="link-title">${escapeHtml(l.title)}</span>
              </a>
            </div>
          `
          )
          .join('')
      : '<p class="empty-state">No external links found.</p>';

  const docOptionsHtml = workspaceFiles
    .map(
      (f) => `
      <option value="${escapeHtml(f)}" ${f === filePath ? 'selected' : ''}>
        ${escapeHtml(f.split(/[\\/]/).pop() || f)}
      </option>
    `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Roxy — ${escapeHtml(fileName)}</title>
  <style>
    :root {
      --font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      --font-code: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace;
      --bg-color: var(--vscode-editor-background, #0d1117);
      --text-color: var(--vscode-editor-foreground, #c9d1d9);
      --text-muted: #8b949e;
      --border-color: var(--vscode-panel-border, #30363d);
      --header-bg: rgba(13, 17, 23, 0.85);
      --card-bg: rgba(22, 27, 34, 0.8);
      --accent-color: #58a6ff;
      --accent-hover: #1f6feb;
      --code-bg: #161b22;
      --code-border: #30363d;
      --highlight-bg: rgba(255, 215, 0, 0.25);
      --speaking-bg: rgba(56, 139, 253, 0.25);
      --speaking-border: #58a6ff;
      --sidebar-width: 280px;
    }

    /* THEMES */
    body.theme-github-dark {
      --bg-color: #0d1117;
      --text-color: #c9d1d9;
      --text-muted: #8b949e;
      --border-color: #30363d;
      --header-bg: rgba(13, 17, 23, 0.9);
      --card-bg: #161b22;
      --accent-color: #58a6ff;
      --code-bg: #161b22;
      --code-border: #30363d;
    }

    body.theme-github-light {
      --bg-color: #ffffff;
      --text-color: #1f2328;
      --text-muted: #656d76;
      --border-color: #d0d7de;
      --header-bg: rgba(255, 255, 255, 0.95);
      --card-bg: #f6f8fa;
      --accent-color: #0969da;
      --accent-hover: #0550ae;
      --code-bg: #f6f8fa;
      --code-border: #d0d7de;
      --highlight-bg: rgba(255, 235, 59, 0.5);
      --speaking-bg: rgba(9, 105, 218, 0.15);
      --speaking-border: #0969da;
    }

    body.theme-sepia {
      --bg-color: #f7f1e5;
      --text-color: #433422;
      --text-muted: #8c7b6c;
      --border-color: #e5dac9;
      --header-bg: rgba(247, 241, 229, 0.95);
      --card-bg: #eee4d1;
      --accent-color: #a45a2a;
      --accent-hover: #80421a;
      --code-bg: #eee4d1;
      --code-border: #d8cbb8;
      --speaking-bg: rgba(164, 90, 42, 0.15);
      --speaking-border: #a45a2a;
    }

    body.theme-amoled {
      --bg-color: #000000;
      --text-color: #f0f6fc;
      --text-muted: #7d8590;
      --border-color: #21262d;
      --header-bg: rgba(0, 0, 0, 0.95);
      --card-bg: #090d13;
      --accent-color: #79c0ff;
      --code-bg: #090d13;
      --code-border: #21262d;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      background-color: var(--bg-color);
      color: var(--text-color);
      font-family: var(--font-family);
      font-size: 16px;
      line-height: 1.65;
      overflow-x: hidden;
      transition: background-color 0.2s ease, color 0.2s ease;
    }

    /* READING PROGRESS BAR */
    #progress-container {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 3px;
      background: transparent;
      z-index: 1000;
    }
    #progress-bar {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #58a6ff, #bc8cff);
      transition: width 0.1s ease-out;
    }

    /* TOP NAVBAR */
    header.reader-navbar {
      position: sticky;
      top: 0;
      z-index: 900;
      backdrop-filter: blur(10px);
      background: var(--header-bg);
      border-bottom: 1px solid var(--border-color);
      padding: 8px 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .nav-left {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 240px;
    }

    .doc-icon {
      font-size: 20px;
    }

    .doc-meta {
      display: flex;
      flex-direction: column;
    }

    .doc-title {
      font-weight: 600;
      font-size: 14px;
      color: var(--text-color);
    }

    .doc-stats {
      font-size: 11px;
      color: var(--text-muted);
    }

    .doc-select {
      background: var(--card-bg);
      color: var(--text-color);
      border: 1px solid var(--border-color);
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 12px;
      outline: none;
      max-width: 160px;
    }

    /* AUDIO CONTROLS */
    .audio-toolbar {
      display: flex;
      align-items: center;
      gap: 6px;
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 4px 10px;
    }

    .btn-audio {
      background: transparent;
      border: none;
      color: var(--text-color);
      cursor: pointer;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px 8px;
      border-radius: 12px;
      transition: background 0.15s ease;
    }
    .btn-audio:hover {
      background: rgba(255, 255, 255, 0.1);
    }
    .btn-audio.active {
      background: var(--accent-color);
      color: #fff;
    }

    .audio-rate-select {
      background: transparent;
      border: none;
      color: var(--text-color);
      font-size: 12px;
      font-weight: 600;
      outline: none;
      cursor: pointer;
    }

    /* RIGHT CONTROLS */
    .nav-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .search-box {
      display: flex;
      align-items: center;
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 6px;
      padding: 3px 8px;
      gap: 4px;
    }
    .search-box input {
      background: transparent;
      border: none;
      color: var(--text-color);
      font-size: 12px;
      width: 110px;
      outline: none;
    }
    .search-count {
      font-size: 10px;
      color: var(--text-muted);
    }

    .btn-icon {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      color: var(--text-color);
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 12px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .btn-icon:hover {
      border-color: var(--accent-color);
    }

    .theme-select {
      background: var(--card-bg);
      color: var(--text-color);
      border: 1px solid var(--border-color);
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 12px;
      outline: none;
      cursor: pointer;
    }

    /* LAYOUT: SIDEBAR + MAIN PROSE */
    .reader-layout {
      display: flex;
      max-width: 1440px;
      margin: 0 auto;
      padding: 24px 16px;
      gap: 32px;
    }

    .reader-sidebar {
      width: var(--sidebar-width);
      flex-shrink: 0;
      position: sticky;
      top: 76px;
      height: calc(100vh - 100px);
      overflow-y: auto;
      padding-right: 12px;
      border-right: 1px solid var(--border-color);
      display: block;
    }

    .sidebar-tabs {
      display: flex;
      border-bottom: 1px solid var(--border-color);
      margin-bottom: 12px;
    }
    .sidebar-tab-btn {
      flex: 1;
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      color: var(--text-muted);
      padding: 6px 4px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      text-align: center;
    }
    .sidebar-tab-btn.active {
      color: var(--accent-color);
      border-bottom-color: var(--accent-color);
    }

    .tab-content {
      display: none;
    }
    .tab-content.active {
      display: block;
    }

    /* TOC LINKS */
    .toc-link {
      display: block;
      color: var(--text-muted);
      text-decoration: none;
      font-size: 13px;
      padding: 4px 8px;
      border-radius: 4px;
      margin-bottom: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      transition: all 0.15s ease;
    }
    .toc-link:hover {
      color: var(--accent-color);
      background: var(--card-bg);
    }
    .toc-link.active {
      color: var(--accent-color);
      background: var(--card-bg);
      font-weight: 600;
      border-left: 2px solid var(--accent-color);
    }
    .toc-level-1 { font-weight: 600; }
    .toc-level-2 { padding-left: 14px; }
    .toc-level-3 { padding-left: 24px; font-size: 12px; }
    .toc-level-4 { padding-left: 34px; font-size: 11px; }

    /* COMMANDS IN SIDEBAR */
    .cmd-item {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 6px;
      padding: 8px;
      margin-bottom: 8px;
    }
    .cmd-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }
    .cmd-badge {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      background: rgba(255, 255, 255, 0.1);
      padding: 2px 6px;
      border-radius: 4px;
    }
    .btn-run-single {
      background: var(--accent-color);
      border: none;
      color: #fff;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 4px;
      cursor: pointer;
    }
    .btn-run-single:hover {
      background: var(--accent-hover);
    }
    .cmd-item pre {
      font-family: var(--font-code);
      font-size: 11px;
      white-space: pre-wrap;
      word-break: break-all;
      color: var(--text-color);
    }

    /* LINKS IN SIDEBAR */
    .link-item {
      margin-bottom: 6px;
    }
    .ext-link {
      color: var(--accent-color);
      text-decoration: none;
      font-size: 12px;
      display: flex;
      align-items: center;
      gap: 6px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ext-link:hover {
      text-decoration: underline;
    }
    .empty-state {
      font-size: 12px;
      color: var(--text-muted);
      font-style: italic;
      padding: 12px 0;
    }

    /* MAIN PROSE CONTENT */
    .reader-main {
      flex: 1;
      min-width: 0;
      max-width: 860px;
      margin: 0 auto;
      padding-bottom: 80px;
    }

    #reader-body {
      transition: font-size 0.15s ease;
    }

    /* TYPOGRAPHY */
    #reader-body h1,
    #reader-body h2,
    #reader-body h3,
    #reader-body h4 {
      color: var(--text-color);
      font-weight: 600;
      margin-top: 1.8em;
      margin-bottom: 0.6em;
      line-height: 1.3;
      scroll-margin-top: 80px;
    }

    #reader-body h1 {
      font-size: 2em;
      border-bottom: 1px solid var(--border-color);
      padding-bottom: 0.3em;
    }
    #reader-body h2 {
      font-size: 1.5em;
      border-bottom: 1px solid var(--border-color);
      padding-bottom: 0.2em;
    }
    #reader-body h3 { font-size: 1.25em; }
    #reader-body h4 { font-size: 1.05em; }

    #reader-body p,
    #reader-body ul,
    #reader-body ol {
      margin-bottom: 1.1em;
    }

    #reader-body ul,
    #reader-body ol {
      padding-left: 2em;
    }

    #reader-body li {
      margin-bottom: 0.4em;
    }

    #reader-body a {
      color: var(--accent-color);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    #reader-body blockquote {
      border-left: 4px solid var(--accent-color);
      padding: 8px 16px;
      color: var(--text-muted);
      background: var(--card-bg);
      border-radius: 0 6px 6px 0;
      margin: 1.2em 0;
    }

    /* MODAL OVERLAY & STATS */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(4px);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .stats-card {
      background: var(--bg-color);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 24px;
      width: 90%;
      max-width: 480px;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.4);
    }
    .stats-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }
    .stat-box {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 12px;
      text-align: center;
      display: flex;
      flex-direction: column;
    }
    .stat-val {
      font-size: 18px;
      font-weight: 700;
      color: var(--accent-color);
    }
    .stat-lbl {
      font-size: 11px;
      color: var(--text-muted);
      margin-top: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .alert-tag {
      font-weight: bold;
      display: inline-block;
      margin-bottom: 4px;
    }
    .alert-note { color: #58a6ff; }
    .alert-tip { color: #3fb950; }
    .alert-important { color: #a371f7; }
    .alert-warning { color: #d29922; }
    .alert-caution { color: #f85149; }

    /* CODE BLOCKS */
    .code-block-container {
      background: var(--code-bg);
      border: 1px solid var(--code-border);
      border-radius: 8px;
      margin: 1.4em 0;
      overflow: hidden;
    }

    .code-header {
      background: rgba(0, 0, 0, 0.2);
      border-bottom: 1px solid var(--code-border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 12px;
      font-size: 11px;
    }

    .code-lang-tag {
      font-weight: 600;
      color: var(--text-muted);
      letter-spacing: 0.5px;
    }

    .code-actions {
      display: flex;
      gap: 6px;
    }

    .btn-copy-code,
    .btn-run-code {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      color: var(--text-color);
      border-radius: 4px;
      padding: 2px 8px;
      font-size: 11px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
      transition: all 0.15s ease;
    }
    .btn-run-code {
      background: var(--accent-color);
      color: #fff;
      border: none;
    }
    .btn-run-code:hover {
      background: var(--accent-hover);
    }
    .btn-copy-code:hover {
      border-color: var(--accent-color);
    }

    .reader-pre {
      padding: 12px 16px;
      overflow-x: auto;
      font-family: var(--font-code);
      font-size: 13px;
      line-height: 1.5;
    }

    /* CODE TOKEN STYLES */
    .theme-github-dark .reader-code { color: #e6edf3; }
    .theme-github-light .reader-code { color: #1f2328; }
    .theme-sepia .reader-code { color: #433422; }
    .theme-amoled .reader-code { color: #ffffff; }

    /* MERMAID DIAGRAM WRAPPER */
    .mermaid-container {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 16px;
      margin: 1.5em 0;
      text-align: center;
      overflow-x: auto;
    }

    #reader-body code:not(pre code) {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      padding: 2px 5px;
      border-radius: 4px;
      font-family: var(--font-code);
      font-size: 0.88em;
    }

    /* TABLES */
    #reader-body table {
      width: 100%;
      border-collapse: collapse;
      margin: 1.4em 0;
      font-size: 14px;
    }
    #reader-body th,
    #reader-body td {
      border: 1px solid var(--border-color);
      padding: 8px 12px;
      text-align: left;
    }
    #reader-body th {
      background: var(--card-bg);
      font-weight: 600;
    }
    #reader-body tr:nth-child(even) {
      background: rgba(255, 255, 255, 0.02);
    }

    /* IMAGES */
    #reader-body img {
      max-width: 100%;
      height: auto;
      border-radius: 6px;
      margin: 8px 0;
    }

    /* SPEAKING HIGHLIGHT */
    .speaking-active {
      background: var(--speaking-bg) !important;
      border-left: 4px solid var(--speaking-border) !important;
      padding-left: 8px !important;
      border-radius: 4px;
      transition: all 0.2s ease;
    }

    /* SEARCH HIGHLIGHT */
    mark.search-match {
      background: var(--highlight-bg);
      color: inherit;
      border-radius: 2px;
      padding: 1px 2px;
    }
    mark.search-match.current-match {
      background: #f1e05a;
      color: #000;
    }

    @media (max-width: 860px) {
      .reader-sidebar {
        display: none;
      }
      .reader-main {
        padding: 0 8px;
      }
    }

    /* PRINT TO PDF STYLING */
    @media print {
      #progress-container,
      .reader-navbar,
      .reader-sidebar,
      .code-actions,
      .btn-copy-code,
      .btn-run-code {
        display: none !important;
      }
      body {
        background: #ffffff !important;
        color: #000000 !important;
        font-size: 12pt !important;
      }
      .reader-layout {
        display: block !important;
        padding: 0 !important;
      }
      .reader-main {
        max-width: 100% !important;
        padding: 0 !important;
      }
      pre {
        page-break-inside: avoid;
        border: 1px solid #ccc !important;
      }
    }
  </style>
</head>
<body class="theme-${initialTheme}" style="font-size: ${initialFontSize}px; font-family: ${fontFamilyCss}; line-height: ${lineHeightVal};">

  <div id="progress-container">
    <div id="progress-bar"></div>
  </div>

  <header class="reader-navbar">
    <div class="nav-left">
      <span class="doc-icon">✨</span>
      <div class="doc-meta">
        <span class="doc-title">Roxy · ${escapeHtml(fileName)}</span>
        <span class="doc-stats">⏱️ ${parsed.readingTimeMinutes} min read · ${parsed.wordCount} words · ${parsed.toc.length} sections</span>
      </div>
      ${
        workspaceFiles.length > 1
          ? `<select id="doc-selector" class="doc-select" title="Switch Markdown File">
               ${docOptionsHtml}
             </select>`
          : ''
      }
    </div>

    <!-- AUDIO READER TOOLBAR -->
    <div class="audio-toolbar">
      <button id="btn-audio-toggle" class="btn-audio" title="Play / Pause Audio Narration with Roxy">
        <span id="audio-icon">▶</span> <span id="audio-label">Listen with Roxy</span>
      </button>
      <button id="btn-audio-stop" class="btn-audio" title="Stop Audio" style="display:none;">
        <span>⏹</span>
      </button>
      <select id="audio-voice" class="audio-rate-select" title="Voice Selection" style="max-width: 120px;">
        <option value="">Default Voice</option>
      </select>
      <select id="audio-rate" class="audio-rate-select" title="Playback Speed">
        <option value="0.8">0.8x</option>
        <option value="1.0" ${initialSpeechRate === 1.0 ? 'selected' : ''}>1.0x</option>
        <option value="1.25">1.25x</option>
        <option value="1.5">1.5x</option>
        <option value="2.0">2.0x</option>
      </select>
    </div>

    <div class="nav-right">
      <!-- IN-PAGE SEARCH -->
      <div class="search-box">
        <span style="font-size: 11px;">🔍</span>
        <input type="text" id="search-input" placeholder="Find in doc..." />
        <span id="search-count" class="search-count"></span>
      </div>

      <!-- FONT CONTROLS -->
      <button id="btn-font-dec" class="btn-icon" title="Decrease Font Size">A-</button>
      <button id="btn-font-inc" class="btn-icon" title="Increase Font Size">A+</button>
      <button id="btn-export-html" class="btn-icon" title="Export to Offline HTML">💾</button>
      <button id="btn-print" class="btn-icon" title="Print to PDF / Printer">🖨️</button>
      <button id="btn-stats" class="btn-icon" title="Document Statistics">📊</button>
      <button id="btn-shortcuts" class="btn-icon" title="Keyboard Shortcuts (?)">⌨️</button>

      <!-- THEME SELECTOR -->
      <select id="theme-selector" class="theme-select" title="Change Theme">
        <option value="auto">Auto (VS Code)</option>
        <option value="github-dark" ${initialTheme === 'github-dark' ? 'selected' : ''}>GitHub Dark</option>
        <option value="github-light" ${initialTheme === 'github-light' ? 'selected' : ''}>GitHub Light</option>
        <option value="sepia" ${initialTheme === 'sepia' ? 'selected' : ''}>Sepia Warm</option>
        <option value="amoled" ${initialTheme === 'amoled' ? 'selected' : ''}>AMOLED Black</option>
      </select>

      <button id="btn-toggle-sidebar" class="btn-icon" title="Toggle Sidebar">📑</button>
    </div>
  </header>

  <div class="reader-layout">
    <!-- STATS MODAL -->
    <div id="stats-overlay" class="modal-overlay" style="display:none;">
      <div class="stats-card">
        <div class="stats-header">
          <h3>📊 Document Analytics</h3>
          <button id="btn-close-stats" class="btn-icon">✕</button>
        </div>
        <div class="stats-grid">
          <div class="stat-box">
            <span class="stat-val">${parsed.wordCount}</span>
            <span class="stat-lbl">Words</span>
          </div>
          <div class="stat-box">
            <span class="stat-val">${parsed.readingTimeMinutes} min</span>
            <span class="stat-lbl">Read Time</span>
          </div>
          <div class="stat-box">
            <span class="stat-val">${parsed.characterCount}</span>
            <span class="stat-lbl">Characters</span>
          </div>
          <div class="stat-box">
            <span class="stat-val">${parsed.headingCount}</span>
            <span class="stat-lbl">Headings</span>
          </div>
          <div class="stat-box">
            <span class="stat-val">${parsed.codeBlockCount}</span>
            <span class="stat-lbl">Code Blocks</span>
          </div>
          <div class="stat-box">
            <span class="stat-val">${parsed.commands.length}</span>
            <span class="stat-lbl">Run Commands</span>
          </div>
        </div>
      </div>
    </div>

    <!-- SHORTCUTS MODAL -->
    <div id="shortcuts-overlay" class="modal-overlay" style="display:none;">
      <div class="stats-card">
        <div class="stats-header">
          <h3>⌨️ Keyboard Shortcuts</h3>
          <button id="btn-close-shortcuts" class="btn-icon">✕</button>
        </div>
        <div style="font-size: 13px; line-height: 1.8;">
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding:4px 0;">
            <span>Next Heading</span> <kbd style="background:var(--card-bg); padding:2px 6px; border-radius:4px; border:1px solid var(--border-color);">J</kbd>
          </div>
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding:4px 0;">
            <span>Previous Heading</span> <kbd style="background:var(--card-bg); padding:2px 6px; border-radius:4px; border:1px solid var(--border-color);">K</kbd>
          </div>
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding:4px 0;">
            <span>Toggle Audio Listen</span> <kbd style="background:var(--card-bg); padding:2px 6px; border-radius:4px; border:1px solid var(--border-color);">Space</kbd>
          </div>
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding:4px 0;">
            <span>Focus Search</span> <kbd style="background:var(--card-bg); padding:2px 6px; border-radius:4px; border:1px solid var(--border-color);">/</kbd>
          </div>
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding:4px 0;">
            <span>Toggle Sidebar</span> <kbd style="background:var(--card-bg); padding:2px 6px; border-radius:4px; border:1px solid var(--border-color);">T</kbd>
          </div>
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding:4px 0;">
            <span>Shortcuts Cheat Sheet</span> <kbd style="background:var(--card-bg); padding:2px 6px; border-radius:4px; border:1px solid var(--border-color);">?</kbd>
          </div>
          <div style="display:flex; justify-content:space-between; padding:4px 0;">
            <span>Close Modals / Clear Search</span> <kbd style="background:var(--card-bg); padding:2px 6px; border-radius:4px; border:1px solid var(--border-color);">Esc</kbd>
          </div>
        </div>
      </div>
    </div>
    <!-- LEFT SIDEBAR -->
    <aside class="reader-sidebar" id="sidebar">
      <div class="sidebar-tabs">
        <button class="sidebar-tab-btn active" data-tab="tab-toc">Outline (${parsed.toc.length})</button>
        <button class="sidebar-tab-btn" data-tab="tab-cmds">Run (${parsed.commands.length})</button>
        <button class="sidebar-tab-btn" data-tab="tab-links">Links (${parsed.links.length})</button>
      </div>

      <div id="tab-toc" class="tab-content active">
        ${tocHtml || '<p class="empty-state">No headings found.</p>'}
      </div>

      <div id="tab-cmds" class="tab-content">
        ${commandsHtml}
      </div>

      <div id="tab-links" class="tab-content">
        ${linksHtml}
      </div>
    </aside>

    <!-- MAIN READER ARTICLE -->
    <main class="reader-main">
      <article id="reader-body">
        ${parsed.html}
      </article>
    </main>
  </div>

  <script>
    const vscode = acquireVsCodeApi();

    // Elements
    const progressBar = document.getElementById('progress-bar');
    const readerBody = document.getElementById('reader-body');
    const searchInput = document.getElementById('search-input');
    const searchCount = document.getElementById('search-count');
    const themeSelector = document.getElementById('theme-selector');
    const btnFontInc = document.getElementById('btn-font-inc');
    const btnFontDec = document.getElementById('btn-font-dec');
    const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
    const sidebar = document.getElementById('sidebar');
    const docSelector = document.getElementById('doc-selector');

    // Audio Elements
    const btnAudioToggle = document.getElementById('btn-audio-toggle');
    const btnAudioStop = document.getElementById('btn-audio-stop');
    const audioIcon = document.getElementById('audio-icon');
    const audioLabel = document.getElementById('audio-label');
    const audioRateSelect = document.getElementById('audio-rate');
    const audioVoiceSelect = document.getElementById('audio-voice');

    let availableVoices = [];

    function populateVoices() {
      if (!('speechSynthesis' in window)) return;
      availableVoices = window.speechSynthesis.getVoices();
      if (availableVoices.length > 0 && audioVoiceSelect) {
        audioVoiceSelect.innerHTML = '<option value="">Default Voice</option>';
        availableVoices.forEach((voice, i) => {
          const opt = document.createElement('option');
          opt.value = i.toString();
          opt.textContent = voice.name + ' (' + voice.lang + ')';
          audioVoiceSelect.appendChild(opt);
        });
      }
    }

    if ('speechSynthesis' in window) {
      populateVoices();
      window.speechSynthesis.onvoiceschanged = populateVoices;
    }

    let currentFontSize = ${initialFontSize};
    let currentSpeechRate = ${initialSpeechRate};
    let isSpeaking = false;
    let isPaused = false;
    let speakableElements = [];
    let currentSpeakIndex = 0;

    // 1. SCROLL PROGRESS BAR & TOC SCROLL-SPY
    window.addEventListener('scroll', () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      progressBar.style.width = scrollPercent + '%';

      // Scroll spy for TOC
      const headings = document.querySelectorAll('.reader-heading');
      let currentAnchor = '';
      headings.forEach((h) => {
        const rect = h.getBoundingClientRect();
        if (rect.top <= 120) {
          currentAnchor = h.id;
        }
      });
      if (currentAnchor) {
        document.querySelectorAll('.toc-link').forEach((link) => {
          if (link.getAttribute('data-anchor') === currentAnchor) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      }
    });

    // 2. RUN CODE BUTTONS & COPY BUTTONS
    document.addEventListener('click', (e) => {
      // Run code button
      const runBtn = e.target.closest('.btn-run-code, .btn-run-single');
      if (runBtn) {
        const code = runBtn.getAttribute('data-code');
        if (code) {
          vscode.postMessage({ command: 'runCommand', code });
          const oldText = runBtn.innerHTML;
          runBtn.innerHTML = '✓ Sent to Terminal';
          setTimeout(() => { runBtn.innerHTML = oldText; }, 1800);
        }
        return;
      }

      // Copy code button
      const copyBtn = e.target.closest('.btn-copy-code');
      if (copyBtn) {
        const code = copyBtn.getAttribute('data-code');
        if (code) {
          vscode.postMessage({ command: 'copyText', code });
          copyBtn.innerHTML = '<span class="icon">✓</span> Copied!';
          setTimeout(() => { copyBtn.innerHTML = '<span class="icon">📋</span> Copy'; }, 1800);
        }
        return;
      }

      // External link interceptor
      const link = e.target.closest('a');
      if (link && link.href) {
        const href = link.getAttribute('href');
        if (href && (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:'))) {
          e.preventDefault();
          vscode.postMessage({ command: 'openExternal', url: href });
        }
      }
    });

    // 3. DOCUMENT SWITCHER
    if (docSelector) {
      docSelector.addEventListener('change', (e) => {
        vscode.postMessage({ command: 'switchDoc', filePath: e.target.value });
      });
    }

    // 4. SIDEBAR TABS
    document.querySelectorAll('.sidebar-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.sidebar-tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        const target = btn.getAttribute('data-tab');
        document.getElementById(target).classList.add('active');
      });
    });

    // Toggle Sidebar
    btnToggleSidebar.addEventListener('click', () => {
      sidebar.style.display = sidebar.style.display === 'none' ? 'block' : 'none';
    });

    // Export HTML & Print
    const btnExportHtml = document.getElementById('btn-export-html');
    if (btnExportHtml) {
      btnExportHtml.addEventListener('click', () => {
        vscode.postMessage({ command: 'exportHtml' });
      });
    }

    const btnPrint = document.getElementById('btn-print');
    if (btnPrint) {
      btnPrint.addEventListener('click', () => {
        window.print();
      });
    }

    // Stats Modal
    const btnStats = document.getElementById('btn-stats');
    const statsOverlay = document.getElementById('stats-overlay');
    const btnCloseStats = document.getElementById('btn-close-stats');
    if (btnStats && statsOverlay && btnCloseStats) {
      btnStats.addEventListener('click', () => {
        statsOverlay.style.display = 'flex';
      });
      btnCloseStats.addEventListener('click', () => {
        statsOverlay.style.display = 'none';
      });
      statsOverlay.addEventListener('click', (e) => {
        if (e.target === statsOverlay) {
          statsOverlay.style.display = 'none';
        }
      });
    }

    // Shortcuts Modal & Keyboard Navigation
    const btnShortcuts = document.getElementById('btn-shortcuts');
    const shortcutsOverlay = document.getElementById('shortcuts-overlay');
    const btnCloseShortcuts = document.getElementById('btn-close-shortcuts');

    if (btnShortcuts && shortcutsOverlay && btnCloseShortcuts) {
      btnShortcuts.addEventListener('click', () => {
        shortcutsOverlay.style.display = 'flex';
      });
      btnCloseShortcuts.addEventListener('click', () => {
        shortcutsOverlay.style.display = 'none';
      });
      shortcutsOverlay.addEventListener('click', (e) => {
        if (e.target === shortcutsOverlay) {
          shortcutsOverlay.style.display = 'none';
        }
      });
    }

    // Global Keydown Handler
    window.addEventListener('keydown', (e) => {
      // Don't intercept when user is typing in search input
      if (document.activeElement === searchInput) {
        if (e.key === 'Escape') {
          searchInput.value = '';
          clearSearchHighlights();
          searchCount.textContent = '';
          searchInput.blur();
        }
        return;
      }

      const headings = Array.from(document.querySelectorAll('.reader-heading'));

      if (e.key === 'j' || e.key === 'J') {
        // Jump to next heading
        const currentScroll = window.scrollY + 140;
        const next = headings.find((h) => h.getBoundingClientRect().top + window.scrollY > currentScroll);
        if (next) {
          next.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else if (e.key === 'k' || e.key === 'K') {
        // Jump to previous heading
        const currentScroll = window.scrollY + 80;
        const prev = [...headings].reverse().find((h) => h.getBoundingClientRect().top + window.scrollY < currentScroll - 20);
        if (prev) {
          prev.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else if (e.key === 't' || e.key === 'T') {
        sidebar.style.display = sidebar.style.display === 'none' ? 'block' : 'none';
      } else if (e.key === '/') {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      } else if (e.key === ' ') {
        e.preventDefault();
        btnAudioToggle.click();
      } else if (e.key === '?') {
        if (shortcutsOverlay) {
          shortcutsOverlay.style.display = shortcutsOverlay.style.display === 'flex' ? 'none' : 'flex';
        }
      } else if (e.key === 'Escape') {
        if (shortcutsOverlay) shortcutsOverlay.style.display = 'none';
        if (statsOverlay) statsOverlay.style.display = 'none';
      }
    });

    // 5. THEMES & FONT SIZE
    themeSelector.addEventListener('change', (e) => {
      document.body.className = 'theme-' + e.target.value;
      vscode.postMessage({ command: 'saveConfig', key: 'theme', value: e.target.value });
    });

    btnFontInc.addEventListener('click', () => {
      if (currentFontSize < 28) {
        currentFontSize += 2;
        document.body.style.fontSize = currentFontSize + 'px';
        vscode.postMessage({ command: 'saveConfig', key: 'fontSize', value: currentFontSize });
      }
    });

    btnFontDec.addEventListener('click', () => {
      if (currentFontSize > 12) {
        currentFontSize -= 2;
        document.body.style.fontSize = currentFontSize + 'px';
        vscode.postMessage({ command: 'saveConfig', key: 'fontSize', value: currentFontSize });
      }
    });

    // 6. IN-DOC LIVE SEARCH
    let searchMatches = [];
    let currentMatchIndex = -1;

    searchInput.addEventListener('input', () => {
      const term = searchInput.value.trim();
      clearSearchHighlights();
      if (!term || term.length < 2) {
        searchCount.textContent = '';
        return;
      }
      highlightSearch(term);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        if (e.shiftKey) {
          prevMatch();
        } else {
          nextMatch();
        }
      }
    });

    function clearSearchHighlights() {
      const marks = readerBody.querySelectorAll('mark.search-match');
      marks.forEach((m) => {
        const parent = m.parentNode;
        parent.replaceChild(document.createTextNode(m.textContent), m);
        parent.normalize();
      });
      searchMatches = [];
      currentMatchIndex = -1;
    }

    function highlightSearch(query) {
      const regex = new RegExp('(' + escapeRegex(query) + ')', 'gi');
      const walker = document.createTreeWalker(readerBody, NodeFilter.SHOW_TEXT, null, false);
      const textNodes = [];
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentNode && !['SCRIPT', 'STYLE', 'CODE', 'PRE'].includes(n.parentNode.nodeName)) {
          textNodes.push(n);
        }
      }

      textNodes.forEach((node) => {
        const text = node.nodeValue;
        if (regex.test(text)) {
          const span = document.createElement('span');
          span.innerHTML = text.replace(regex, '<mark class="search-match">$1</mark>');
          node.parentNode.replaceChild(span, node);
        }
      });

      searchMatches = Array.from(readerBody.querySelectorAll('mark.search-match'));
      if (searchMatches.length > 0) {
        searchCount.textContent = searchMatches.length + ' matches';
        currentMatchIndex = 0;
        focusMatch(0);
      } else {
        searchCount.textContent = '0 matches';
      }
    }

    function focusMatch(idx) {
      searchMatches.forEach((m) => m.classList.remove('current-match'));
      if (searchMatches[idx]) {
        searchMatches[idx].classList.add('current-match');
        searchMatches[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
        searchCount.textContent = (idx + 1) + '/' + searchMatches.length;
      }
    }

    function nextMatch() {
      if (searchMatches.length === 0) return;
      currentMatchIndex = (currentMatchIndex + 1) % searchMatches.length;
      focusMatch(currentMatchIndex);
    }

    function prevMatch() {
      if (searchMatches.length === 0) return;
      currentMatchIndex = (currentMatchIndex - 1 + searchMatches.length) % searchMatches.length;
      focusMatch(currentMatchIndex);
    }

    function escapeRegex(str) {
      return str.replace(/[.*+?^$\\{}()|[\\]\\\\]/g, '\\\\$&');
    }

    // 7. TEXT-TO-SPEECH (TTS) AUDIO PLAYER
    function initSpeechElements() {
      speakableElements = Array.from(
        readerBody.querySelectorAll('h1, h2, h3, h4, p, li, blockquote')
      ).filter((el) => el.textContent.trim().length > 0);
    }

    initSpeechElements();

    btnAudioToggle.addEventListener('click', () => {
      if (!('speechSynthesis' in window)) {
        alert('Web Speech API is not supported in this environment.');
        return;
      }
      if (isSpeaking && !isPaused) {
        window.speechSynthesis.pause();
        isPaused = true;
        audioIcon.textContent = '▶';
        audioLabel.textContent = 'Resume';
        btnAudioToggle.classList.remove('active');
      } else if (isSpeaking && isPaused) {
        window.speechSynthesis.resume();
        isPaused = false;
        audioIcon.textContent = '⏸';
        audioLabel.textContent = 'Pause';
        btnAudioToggle.classList.add('active');
      } else {
        startSpeech(0);
      }
    });

    btnAudioStop.addEventListener('click', stopSpeech);

    audioRateSelect.addEventListener('change', (e) => {
      currentSpeechRate = parseFloat(e.target.value);
      vscode.postMessage({ command: 'saveConfig', key: 'speechRate', value: currentSpeechRate });
      if (isSpeaking) {
        const nextIdx = currentSpeakIndex;
        window.speechSynthesis.cancel();
        startSpeech(nextIdx);
      }
    });

    function startSpeech(startIndex) {
      window.speechSynthesis.cancel();
      initSpeechElements();
      if (speakableElements.length === 0) return;

      currentSpeakIndex = startIndex >= 0 && startIndex < speakableElements.length ? startIndex : 0;
      isSpeaking = true;
      isPaused = false;

      audioIcon.textContent = '⏸';
      audioLabel.textContent = 'Pause';
      btnAudioToggle.classList.add('active');
      btnAudioStop.style.display = 'inline-flex';

      speakNext();
    }

    function speakNext() {
      if (!isSpeaking || currentSpeakIndex >= speakableElements.length) {
        stopSpeech();
        return;
      }

      speakableElements.forEach((el) => el.classList.remove('speaking-active'));
      const activeEl = speakableElements[currentSpeakIndex];
      activeEl.classList.add('speaking-active');
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

      const text = activeEl.textContent.trim();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = currentSpeechRate;

      if (audioVoiceSelect && audioVoiceSelect.value !== '') {
        const voiceIdx = parseInt(audioVoiceSelect.value, 10);
        if (availableVoices[voiceIdx]) {
          utterance.voice = availableVoices[voiceIdx];
        }
      }

      utterance.onend = () => {
        if (isSpeaking) {
          currentSpeakIndex++;
          speakNext();
        }
      };

      utterance.onerror = (err) => {
        console.error('Speech error:', err);
        if (isSpeaking) {
          currentSpeakIndex++;
          speakNext();
        }
      };

      window.speechSynthesis.speak(utterance);
    }

    function stopSpeech() {
      isSpeaking = false;
      isPaused = false;
      window.speechSynthesis.cancel();
      speakableElements.forEach((el) => el.classList.remove('speaking-active'));
      audioIcon.textContent = '▶';
      audioLabel.textContent = 'Listen';
      btnAudioToggle.classList.remove('active');
      btnAudioStop.style.display = 'none';
    }

    // Double-click any paragraph or heading to start reading from there!
    readerBody.addEventListener('dblclick', (e) => {
      const target = e.target.closest('h1, h2, h3, h4, p, li, blockquote');
      if (target) {
        const idx = speakableElements.indexOf(target);
        if (idx !== -1) {
          startSpeech(idx);
        }
      }
    });

    // Handle messages from VS Code Host
    window.addEventListener('message', (event) => {
      const msg = event.data;
      if (msg && msg.command === 'scrollToAnchor') {
        const target = document.getElementById(msg.anchor);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });

    ${autoStartSpeech ? 'setTimeout(() => { startSpeech(0); }, 500);' : ''}
  </script>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
