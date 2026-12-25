import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { auditSite, formatAuditTable } from '../src/audit.js';
import type { FetchLike } from '../src/audit.js';
const robots = readFileSync('test/fixtures/good-robots.txt', 'utf8');
const llms = readFileSync('test/fixtures/good-llms.txt', 'utf8');
function fakeFetch(robotsStatus = 200, llmsStatus = 200): FetchLike {
  return async (url: string) => ({ status: url.endsWith('/robots.txt') ? robotsStatus : llmsStatus, text: async () => (url.endsWith('/robots.txt') ? robots : llms) });
}
describe('auditSite', () => {
  it('passes a good site', async () => { const r = await auditSite('https://example.com/', fakeFetch()); expect(r.pass).toBe(true); expect(r.robotsStatus).toBe(200); expect(r.bots.find((b) => b.bot.userAgent === 'GPTBot')?.allowed).toBe(false); });
  it('fails when robots.txt 404s', async () => { const r = await auditSite('https://example.com', fakeFetch(404)); expect(r.pass).toBe(false); });
  it('handles fetch errors', async () => { const r = await auditSite('https://example.com', async () => { throw new Error('boom'); }); expect(r.pass).toBe(false); });
  it('formatAuditTable includes header and PASS', async () => { const t = formatAuditTable(await auditSite('https://example.com', fakeFetch())); expect(t).toContain('PASS'); expect(t).toContain('GPTBot'); });
});
