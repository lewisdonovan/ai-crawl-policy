import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { lintLlmsTxt } from '../src/llms.js';
describe('lintLlmsTxt', () => {
  it('accepts good fixture', () => { const r = lintLlmsTxt(readFileSync('test/fixtures/good-llms.txt', 'utf8')); expect(r.valid).toBe(true); expect(r.title).toBe('Example Site'); });
  it('rejects bad fixture', () => { const r = lintLlmsTxt(readFileSync('test/fixtures/bad-llms.txt', 'utf8')); expect(r.valid).toBe(false); expect(r.diagnostics.some((d) => d.code === 'missing-title')).toBe(true); expect(r.diagnostics.some((d) => d.code === 'bad-link')).toBe(true); });
  it('empty and duplicates', () => {
    expect(lintLlmsTxt('').valid).toBe(false);
    const dup = lintLlmsTxt('# T\n\n> s\n\n## A\n\n- [A](https://x.test/a): d\n- [B](https://x.test/a): d\n');
    expect(dup.diagnostics.some((d) => d.code === 'duplicate-url')).toBe(true);
    expect(lintLlmsTxt('# T\n\n> s\n\n## A\n\n- [A](/rel): d\n').diagnostics.some((d) => d.code === 'relative-url')).toBe(true);
  });
});
