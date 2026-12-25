import type { LlmsLintResult, LlmsDiagnostic } from './types.js';

export function lintLlmsTxt(text: string): LlmsLintResult {
  const diagnostics: LlmsDiagnostic[] = [];
  const add = (severity: LlmsDiagnostic['severity'], code: string, message: string, line?: number) => diagnostics.push({ severity, code, message, line });
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (!text.trim()) { add('error', 'empty', 'llms.txt is empty'); return { valid: false, diagnostics }; }
  const h1Indexes = lines.map((l, i) => (/^#\s+\S/.test(l) ? i : -1)).filter((i) => i >= 0);
  let title: string | undefined;
  if (h1Indexes.length === 0) add('error', 'missing-title', 'Missing H1 title ("# Site Name")');
  if (h1Indexes.length > 1) add('error', 'multiple-titles', `Expected exactly one H1 title, found ${h1Indexes.length}`, h1Indexes[1] + 1);
  if (h1Indexes.length) {
    title = lines[h1Indexes[0]].replace(/^#\s+/, '').trim();
    const firstContent = lines.findIndex((l) => l.trim());
    if (h1Indexes[0] !== firstContent) add('error', 'title-not-first', 'H1 title must be the first non-empty line', h1Indexes[0] + 1);
  }
  if (!lines.some((l) => /^>\s*\S/.test(l))) add('warning', 'missing-summary', 'No blockquote summary after the title; llmstxt.org recommends one');
  const seenUrls = new Set<string>(); let linkCount = 0; let inOptional = false;
  lines.forEach((l, idx) => {
    const line = idx + 1;
    const h2 = l.match(/^##\s+(\S.*)$/); if (h2) inOptional = h2[1].trim().toLowerCase() === 'optional';
    if (/^#{3,}\s/.test(l)) add('warning', 'deep-heading', 'Use H2 for sections; deeper headings are not part of the llmstxt.org spec', line);
    const link = l.match(/^-\s+\[([^\]]+)\]\(([^)\s]+)\)(?::\s*(.+))?$/);
    if (/^-\s+\[/.test(l) && !link) add('error', 'bad-link', `Malformed list link (expected "- [Title](URL): description"): "${l.trim()}"`, line);
    if (link) {
      linkCount++;
      if (seenUrls.has(link[2])) add('warning', 'duplicate-url', `Duplicate URL: ${link[2]}`, line);
      seenUrls.add(link[2]);
      if (!/^https?:\/\//i.test(link[2])) add('warning', 'relative-url', `Relative link "${link[2]}" is allowed but absolute URLs are clearer`, line);
      if (!link[3]) add('info', 'link-no-description', `Link "${link[1]}" has no description`, line);
    }
    if (/^#{1,2}\s*$/.test(l)) add('error', 'empty-heading', 'Heading with no text', line);
  });
  if (linkCount === 0) add('warning', 'no-links', 'No links found; llms.txt should link to key pages');
  if (inOptional && linkCount === 0) add('warning', 'empty-optional', '"## Optional" section has no links');
  return { valid: !diagnostics.some((d) => d.severity === 'error'), diagnostics, title };
}
