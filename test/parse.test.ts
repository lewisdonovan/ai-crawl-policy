import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseRobots, isAllowed, selectGroup, effectiveSignals } from '../src/parse.js';
import { parseContentSignal, formatContentSignal } from '../src/signals.js';
const good = () => parseRobots(readFileSync('test/fixtures/good-robots.txt', 'utf8'));
describe('parseRobots', () => {
  it('parses groups, signals, sitemap', () => {
    const p = good(); expect(p.groups).toHaveLength(2);
    expect(p.groups[0].signals).toEqual({ search: 'yes', 'ai-input': 'no', 'ai-train': 'no' });
    expect(p.sitemaps).toEqual(['https://example.com/sitemap.xml']);
    expect(p.diagnostics.some((d) => d.severity === 'error')).toBe(false);
  });
  it('flags bad file with errors', () => {
    const p = parseRobots(readFileSync('test/fixtures/bad-robots.txt', 'utf8'));
    expect(p.diagnostics.some((d) => d.severity === 'error')).toBe(true);
    expect(p.diagnostics.some((d) => d.message.includes('Invalid Crawl-delay'))).toBe(true);
    expect(p.diagnostics.some((d) => d.message.includes('Unknown Content-Signal'))).toBe(true);
    expect(p.diagnostics.some((d) => d.message.includes('before any User-agent'))).toBe(true);
  });
  it('handles empty input', () => { expect(parseRobots('').diagnostics.some((d) => d.severity === 'error')).toBe(true); });
  it('selectGroup prefers specific over * and isAllowed longest-match', () => {
    const p = good(); expect(selectGroup(p, 'GPTBot/1.0')?.userAgents).toEqual(['GPTBot']);
    expect(isAllowed(p, 'GPTBot', '/anything')).toBe(false);
    expect(isAllowed(p, 'Googlebot', '/private/x')).toBe(false);
    expect(isAllowed(p, 'Googlebot', '/public')).toBe(true);
    expect(effectiveSignals(p, 'GPTBot')).toEqual({ search: 'yes', 'ai-input': 'no', 'ai-train': 'no' });
  });
  it('parseContentSignal round-trips', () => {
    const { signals, diagnostics } = parseContentSignal('search=yes, ai-train=no');
    expect(signals).toEqual({ search: 'yes', 'ai-train': 'no' }); expect(diagnostics).toHaveLength(0);
    expect(formatContentSignal(signals)).toBe('search=yes, ai-train=no');
    expect(parseContentSignal('noequals').diagnostics[0].severity).toBe('error');
  });
});
