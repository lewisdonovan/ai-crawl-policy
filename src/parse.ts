import type { ParsedRobots, RobotsGroup, Diagnostic } from './types.js';
import { parseContentSignal, validateSignals } from './signals.js';

const KNOWN = new Set(['user-agent', 'allow', 'disallow', 'crawl-delay', 'content-signal', 'license', 'sitemap', 'host']);

export function parseRobots(text: string): ParsedRobots {
  const diagnostics: Diagnostic[] = [];
  const groups: RobotsGroup[] = []; const sitemaps: string[] = [];
  let host: string | undefined; let current: RobotsGroup | null = null; let seenRule = false;
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  lines.forEach((raw, idx) => {
    const line = idx + 1; const noComment = raw.replace(/#.*$/, ''); const trimmed = noComment.trim();
    if (!trimmed) { current = null; seenRule = false; return; }
    const colon = trimmed.indexOf(':');
    if (colon === -1) { diagnostics.push({ severity: 'warning', line, message: `Skipping unparsable line: "${trimmed}"` }); return; }
    const key = trimmed.slice(0, colon).trim().toLowerCase();
    const value = trimmed.slice(colon + 1).trim();
    if (!KNOWN.has(key)) { diagnostics.push({ severity: 'warning', line, message: `Unknown directive "${key}"; ignored by most crawlers` }); return; }
    if (key === 'user-agent') {
      if (!value) { diagnostics.push({ severity: 'error', line, message: 'Empty User-agent value' }); return; }
      if (!current || seenRule) { current = { userAgents: [], rules: [], line }; groups.push(current); seenRule = false; }
      current.userAgents.push(value); return;
    }
    if (key === 'sitemap') {
      if (!/^https?:\/\//i.test(value)) diagnostics.push({ severity: 'warning', line, message: `Sitemap URL should be absolute: "${value}"` });
      sitemaps.push(value); return;
    }
    if (key === 'host') { host = value; return; }
    if (!current) { diagnostics.push({ severity: 'error', line, message: `"${key}" appears before any User-agent; line ignored` }); return; }
    seenRule = true;
    if (key === 'allow' || key === 'disallow') {
      if (!value) diagnostics.push({ severity: 'warning', line, message: `Empty ${key} matches nothing; use "Disallow: /" to block everything` });
      current.rules.push({ type: key, path: value, line });
    } else if (key === 'crawl-delay') {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) diagnostics.push({ severity: 'error', line, message: `Invalid Crawl-delay "${value}": expected a non-negative number` });
      else current.crawlDelay = n;
    } else if (key === 'content-signal') {
      const parsed = parseContentSignal(value, line);
      diagnostics.push(...parsed.diagnostics);
      current.signals = { ...current.signals, ...parsed.signals };
      if (!current.userAgents.some((u) => u === '*')) diagnostics.push({ severity: 'warning', line, message: 'Content-Signal outside the "*" group may not be respected by all crawlers; put it in the "*" group' });
    } else if (key === 'license') {
      if (!/^https?:\/\//i.test(value)) diagnostics.push({ severity: 'warning', line, message: `License value should be an absolute URL (RSL): "${value}"` });
      current.license = value;
    }
  });
  if (groups.length === 0) diagnostics.push({ severity: 'error', message: 'No User-agent groups found' });
  for (const g of groups) {
    if (g.userAgents.length === 0) diagnostics.push({ severity: 'error', line: g.line, message: 'Group has no User-agent' });
    if (g.userAgents.length > 0 && g.rules.length === 0 && !g.signals && !g.crawlDelay && !g.license)
      diagnostics.push({ severity: 'warning', line: g.line, message: `Group for ${g.userAgents.join(', ')} has no rules` });
  }
  const star = groups.find((g) => g.userAgents.includes('*'));
  if (star) diagnostics.push(...validateSignals(star.signals, star.line));
  else diagnostics.push({ severity: 'warning', message: 'No "*" group; crawlers without a specific group get no rules' });
  return { groups, sitemaps, host, diagnostics, raw: text };
}

export function validateRobots(text: string): Diagnostic[] { return parseRobots(text).diagnostics; }

export function selectGroup(parsed: ParsedRobots, userAgent: string): RobotsGroup | undefined {
  const token = (userAgent.split(/[\s/]/, 1)[0] ?? '').toLowerCase();
  const specific = parsed.groups.filter((g) => g.userAgents.some((u) => u.toLowerCase() === token && u !== '*'));
  if (specific.length) return specific[0];
  return parsed.groups.find((g) => g.userAgents.includes('*'));
}

function ruleMatches(pattern: string, path: string): boolean {
  if (!pattern) return false;
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$$/, '$');
  return new RegExp(`^${escaped}`).test(path);
}

export function isAllowed(parsed: ParsedRobots, userAgent: string, path: string): boolean {
  const group = selectGroup(parsed, userAgent); if (!group) return true;
  let bestLen = -1; let allowed = true;
  for (const rule of group.rules) {
    if (ruleMatches(rule.path, path) && rule.path.length > bestLen) { bestLen = rule.path.length; allowed = rule.type === 'allow'; }
    else if (ruleMatches(rule.path, path) && rule.path.length === bestLen && rule.type === 'allow') allowed = true;
  }
  return allowed;
}

export function effectiveSignals(parsed: ParsedRobots, userAgent: string) {
  const group = selectGroup(parsed, userAgent);
  const star = parsed.groups.find((g) => g.userAgents.includes('*'));
  return group?.signals ?? star?.signals;
}
