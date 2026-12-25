# ai-crawl-policy

**robots.txt, Content Signals, AI bot lists and llms.txt — one TypeScript library, CLI and GitHub Action.**

[![CI](https://github.com/lewisdonovan/ai-crawl-policy/actions/workflows/ci.yml/badge.svg)](https://github.com/lewisdonovan/ai-crawl-policy/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/ai-crawl-policy)](https://www.npmjs.com/package/ai-crawl-policy)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-blue)](package.json)

`robots-parser` (10M weekly downloads) does not parse Cloudflare's `Content-Signal`
lines or RSL `License:` directives — verified against v3.1.2 on 2026-12-25.
This package fills that gap: it parses and validates robots.txt with
`Content-Signal` and `License:`, generates a policy from presets, lints
llms.txt, audits a live site, and fails CI when your robots.txt drifts.

## 30-second quick start

```bash
npx ai-crawl-policy audit https://example.com
npx ai-crawl-policy generate --preset search-only --output robots.txt
npx ai-crawl-policy lint robots.txt
```

```ts
import { generateRobots, parseRobots, lintLlmsTxt } from 'ai-crawl-policy';

const robots = generateRobots({ preset: 'search-only' }); // or 'open' | 'no-training'
const parsed = parseRobots(robots); // groups, signals, licenses, diagnostics
const result = lintLlmsTxt(await Bun.file('llms.txt').text());
```

## Presets

| Preset | Signals | Effect |
|---|---|---|
| `open` | `search=yes, ai-input=yes, ai-train=yes` | Allow every AI crawler |
| `search-only` | `search=yes, ai-input=no, ai-train=no` | Search bots only; block training and user-fetch bots |
| `no-training` | `search=yes, ai-input=yes, ai-train=no` | Block training bots only |

Custom rules override presets: `{ userAgents, allow, disallow, signals, crawlDelay, license }`.

## Bot list

30 known AI crawlers in one data file, `src/data/bots.json`, each with vendor,
purpose (`training` | `search` | `user-fetch` | `other`) and a source URL.
A weekly workflow checks [ai-robots-txt/ai.robots.txt](https://github.com/ai-robots-txt/ai.robots.txt)
and opens a PR adding new bots as `status: "unreviewed"` for a human to vet.

## GitHub Action

```yaml
jobs:
  policy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: lewisdonovan/ai-crawl-policy@v1
        with:
          config: ai-crawl-policy.json
          robots: robots.txt
          llms: llms.txt
```

## API reference

| Export | Purpose |
|---|---|
| `parseRobots(text)` | Parse robots.txt into groups, signals, licenses, sitemaps + diagnostics |
| `validateRobots(text)` | Diagnostics only |
| `isAllowed(parsed, userAgent, path)` | RFC 9309 longest-match allow/disallow decision |
| `selectGroup` / `effectiveSignals` | Group selection and inherited Content-Signal |
| `parseContentSignal` / `formatContentSignal` | Content-Signal line parsing/serialization |
| `generateRobots(options)` | Presets or custom rules → robots.txt text |
| `lintLlmsTxt(text)` | llmstxt.org linter, returns `{ valid, diagnostics, title }` |
| `auditSite(url, fetch?)` / `formatAuditTable` | Fetch robots.txt + llms.txt, per-bot allow/signals table |
| `BOTS`, `botsByPurpose`, `findBot` | Bot data (`ai-crawl-policy/bots`) |

CLI: `audit <url> [--json]`, `generate [--preset …] [--config …] [--output …]`,
`lint <file> [--type robots|llms]`, `check --config … [--robots …] [--llms …]`.

## Comparison

| | ai-crawl-policy | robots-parser | ai.robots.txt |
|---|---|---|---|
| Parse robots.txt | Yes | Yes | No (list only) |
| Content-Signal | Yes | No (v3.1.2) | No |
| RSL `License:` | Yes | No | No |
| Generate presets | Yes | No | No |
| llms.txt lint | Yes | No | No |
| Live audit + Action | Yes | No | No |

## FAQ

**Does this enforce policy?** No. It parses, generates and audits. Crawlers decide
whether to obey robots.txt and Content Signals.

**What if a signal is missing?** Unspecified signals are treated as not granted
and flagged as warnings. Put `Content-Signal` in the `*` group.

**Is llms.txt required?** No. The audit warns when it is missing; the linter
only validates files you have.

**CommonJS?** Yes — ESM and CJS builds with full types, Node 20+.

## Sponsors

Free and MIT. If this saves you time, [sponsor on GitHub](https://github.com/sponsors/lewisdonovan).

## Licence

MIT — see [LICENSE](LICENSE).
