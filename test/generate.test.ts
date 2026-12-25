import { describe, it, expect } from 'vitest';
import { generateRobots, PRESETS } from '../src/generate.js';
import { BOTS, botsByPurpose, findBot } from '../src/bots.js';
import { parseRobots } from '../src/parse.js';
describe('generate', () => {
  it('bot list has sources and purposes', () => {
    expect(BOTS.length).toBeGreaterThanOrEqual(25);
    for (const b of BOTS) { expect(b.source).toMatch(/^https:\/\//); expect(['training', 'search', 'user-fetch', 'other']).toContain(b.purpose); }
    expect(botsByPurpose('training').length).toBeGreaterThan(5);
    expect(findBot('GPTBot/1.0')?.vendor).toBe('OpenAI');
  });
  it('open preset allows all and grants all signals', () => {
    const out = generateRobots({ preset: 'open' }); const p = parseRobots(out);
    expect(p.diagnostics.some((d) => d.severity === 'error')).toBe(false);
    expect(out).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=yes');
    expect(out).not.toContain('Disallow: /');
  });
  it('search-only disallows training and user-fetch', () => {
    const out = generateRobots({ preset: 'search-only' });
    expect(out).toContain('User-agent: GPTBot'); expect(out).toContain('Disallow: /');
    expect(out).toContain('Content-Signal: search=yes, ai-input=no, ai-train=no');
  });
  it('no-training disallows only training', () => {
    const out = generateRobots({ preset: 'no-training' });
    expect(out).toMatch(/User-agent: OAI-SearchBot[\s\S]*?Allow: \//);
  });
  it('custom rules and license', () => {
    const out = generateRobots({ rules: [{ userAgents: ['*'], allow: ['/'], signals: { search: 'yes' }, license: 'https://example.com/license' }] });
    expect(out).toContain('License: https://example.com/license');
    expect(Object.keys(PRESETS)).toEqual(['open', 'search-only', 'no-training']);
  });
  it('generated output parses without errors for every preset', () => {
    for (const preset of ['open', 'search-only', 'no-training'] as const)
      expect(parseRobots(generateRobots({ preset })).diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
  });
});
import { botUserAgents } from '../src/bots.js';
import { presetNames } from '../src/generate.js';
describe('helpers', () => {
  it('botUserAgents and presetNames', () => {
    expect(botUserAgents('search')).toContain('Googlebot');
    expect(botUserAgents().length).toBe(BOTS.length);
    expect(presetNames()).toEqual(['open', 'search-only', 'no-training']);
  });
});
