/**
 * Build a real screenshot from a cached grokscope --json result.
 *
 * Renders the cached result through the SHIPPED formatter with ansi=true, so the
 * image shows exactly what a real TTY shows (same headers, same clickable
 * citations, same recency tags), then converts that ANSI to HTML. Nothing here
 * invents content: every character comes from a real API response.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { renderResult } from 'file:///d:/Repos/ideas/grokscope/dist/formatter.js';

const [, , jsonPath, outPath, cmdLine, maxLinesArg] = process.argv;
const maxLines = Number(maxLinesArg) || 0;
const d = JSON.parse(readFileSync(jsonPath, 'utf8'));

// Reconstruct the GrokResult the formatter expects.
const result = {
  content: d.content,
  citations: d.citations.map((c) => ({ url: c.url, ...(c.title ? { title: c.title } : {}) })),
  usage: d.usage,
  allSourceUrls: d.allSourceUrls,
};

let ansi = renderResult(result, true);

// The real answer runs ~60 lines, far too tall for a usable image. Keep the
// opening summary and the full Sources block (the part that proves the tool
// cites real posts), and mark the elision honestly.
if (maxLines) {
  const all = ansi.split('\n');
  const srcIdx = all.findIndex((l) => l.includes('Sources'));
  // Only trim when Sources actually falls past the cut. Otherwise the head
  // already contains them and appending would duplicate the whole block.
  if (srcIdx > maxLines) {
    ansi = [
      ...all.slice(0, maxLines),
      '',
      `\x1b[2m  ... ${srcIdx - maxLines} more lines ...\x1b[22m`,
      ...all.slice(srcIdx),
    ].join('\n');
  }
}

const esc = (s) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** ANSI + OSC 8 -> HTML spans. Mirrors the SGR codes formatter.ts emits. */
function ansiToHtml(input) {
  let out = '';
  let i = 0;
  const open = [];
  const closeAll = () => open.splice(0).reverse().map(() => '</span>').join('');
  while (i < input.length) {
    // OSC 8 hyperlink: ESC ]8;;URL ESC \ label ESC ]8;; ESC \
    if (input.startsWith('\x1b]8;;', i)) {
      const urlEnd = input.indexOf('\x1b\\', i);
      if (urlEnd === -1) break;
      const url = input.slice(i + 5, urlEnd);
      const rest = input.indexOf('\x1b]8;;\x1b\\', urlEnd);
      const label = input.slice(urlEnd + 2, rest === -1 ? undefined : rest);
      if (!url) { i = urlEnd + 2; continue; }
      const safeUrl = /^https?:\/\//i.test(url) ? esc(url) : '#';
      out += `<a href="${safeUrl}">${esc(label.replace(/\x1b\[[0-9;]*m/g, ''))}</a>`;
      // Terminator is ESC ] 8 ; ; ESC \  == 7 chars; advancing 6 leaks a stray "\".
      i = (rest === -1 ? urlEnd : rest) + 7;
      continue;
    }
    const m = /^\x1b\[([0-9;]*)m/.exec(input.slice(i));
    if (m) {
      const code = m[1];
      const cls = { 1: 'b', 2: 'd', 4: 'u', 34: 'c' }[code];
      if (cls) { out += `<span class="${cls}">`; open.push(cls); }
      else if (['22', '24', '39', '0'].includes(code) && open.length) { out += '</span>'; open.pop(); }
      i += m[0].length;
      continue;
    }
    out += esc(input[i]);
    i += 1;
  }
  return out + closeAll();
}

const body = ansiToHtml(ansi);

const usage = d.usage;
const costLine = `${usage.totalTokens.toLocaleString()} tokens · ~$${usage.estimatedCostUsd.toFixed(4)}`;

const html = `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<style>
  :root {
    color-scheme: light;
    --bg: #f8f8f9;
    --surface: #ffffff;
    --surface-2: #ffffff;
    --surface-subtle: #f1f1f3;
    --border: rgba(15, 15, 20, 0.08);
    --border-strong: rgba(15, 15, 20, 0.16);
    --ink: #111113;
    --ink-2: #52525b;
    --ink-3: #71717a;
    --accent: #d94e2a;
    --accent-soft: rgba(217, 78, 42, 0.10);
    --forest: #15803d;
    --forest-soft: rgba(21, 128, 61, 0.10);
    --forest-ink: #14532d;
    --steel: #0369a1;
    --dot-grid: rgba(15, 15, 20, 0.06);
    --shadow-sm: 0 1px 2px rgba(15, 15, 20, 0.05);
    --shadow-md: 0 10px 28px rgba(15, 15, 20, 0.10);
    --radius-sm: 6px;
    --radius: 10px;
    --font-ui: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    accent-color: var(--accent);
  }
  html[data-theme="dark"] {
    color-scheme: dark;
    --bg: #0c0c0d;
    --surface: #131315;
    --surface-2: #1a1a1d;
    --surface-subtle: #1f1f23;
    --border: rgba(255, 255, 255, 0.08);
    --border-strong: rgba(255, 255, 255, 0.15);
    --ink: #f4f4f6;
    --ink-2: #a1a1aa;
    --ink-3: #7c7c86;
    --accent: #f06a43;
    --accent-soft: rgba(240, 106, 67, 0.14);
    --forest: #34d399;
    --forest-soft: rgba(52, 211, 153, 0.13);
    --forest-ink: #a7f3d0;
    --steel: #60a5fa;
    --dot-grid: rgba(255, 255, 255, 0.06);
    --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.35), 0 1px 0 rgba(255, 255, 255, 0.04) inset;
    --shadow-md: 0 12px 32px rgba(0, 0, 0, 0.50);
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 1200px;
    background-color: var(--bg);
    background-image: radial-gradient(var(--dot-grid) 1px, transparent 1px);
    background-size: 18px 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 36px 40px;
    font-family: var(--font-mono);
    -webkit-font-smoothing: antialiased;
  }
  .win {
    width: 1120px;
    background: var(--surface);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius);
    box-shadow: var(--shadow-md);
    overflow: hidden;
  }
  .bar {
    height: 44px;
    background: var(--surface-2);
    border-bottom: 1px solid var(--border);
    padding: 0 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .bar-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .brand-mark {
    display: block;
    width: 16px;
    height: 16px;
    color: var(--ink);
    flex-shrink: 0;
  }
  .title {
    font-family: var(--font-ui);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--ink);
  }
  .title-sep {
    color: var(--border-strong);
    font-size: 12px;
  }
  .title-sub {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
  }
  .bar-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 24px;
    padding: 0 8px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--surface-subtle);
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--ink-2);
  }
  .chip-ok {
    background: var(--forest-soft);
    border-color: transparent;
    color: var(--forest-ink);
  }
  .chip-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--forest);
  }
  .body {
    padding: 22px 26px 20px;
    color: var(--ink);
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    font-size: 13.5px;
    line-height: 1.56;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .prompt { color: var(--accent); font-weight: 700; }
  .b { font-weight: 700; color: var(--ink); }
  .d { color: var(--ink-3); }
  .u { text-decoration: underline; text-underline-offset: 2px; }
  .c { color: var(--steel); }
  a { color: var(--steel); text-decoration: underline; text-underline-offset: 2px; }
  .foot {
    height: 36px;
    padding: 0 26px;
    background: var(--surface-2);
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    font-size: 11px;
    color: var(--ink-3);
  }
  .cost { color: var(--ink-2); font-weight: 600; }
  .foot-right { letter-spacing: 0.06em; text-transform: uppercase; font-size: 10px; }
</style>
</head>
<body>
  <div class="win">
    <div class="bar">
      <div class="bar-left">
        <svg class="brand-mark" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="0.75" y="0.75" width="14.5" height="14.5" rx="2" stroke="currentColor" stroke-width="1.25"/>
          <rect x="3" y="3" width="5.5" height="5.5" rx="0.75" fill="var(--accent)"/>
          <line x1="10.25" y1="3.5" x2="13" y2="3.5" stroke="currentColor" stroke-width="1.25" stroke-linecap="square"/>
          <line x1="10.25" y1="6.5" x2="13" y2="6.5" stroke="currentColor" stroke-width="1.25" stroke-linecap="square"/>
          <line x1="3" y1="11.5" x2="13" y2="11.5" stroke="currentColor" stroke-width="1.25" stroke-linecap="square"/>
        </svg>
        <span class="title">grokscope</span>
        <span class="title-sep">/</span>
        <span class="title-sub">Windows Terminal</span>
      </div>
      <div class="bar-right">
        <span class="chip chip-ok"><span class="chip-dot"></span>OSC-8</span>
        <span class="chip">TTY</span>
      </div>
    </div>
    <div class="body"><span class="prompt">❯</span> ${esc(cmdLine)}

${body}</div>
    <div class="foot">
      <span class="cost">${costLine}</span>
      <span class="foot-right">Booyaka101 · Live X Search</span>
    </div>
  </div>
</body>
</html>`;

writeFileSync(outPath, html);
console.log(`wrote ${outPath} (${html.length} bytes)`);
