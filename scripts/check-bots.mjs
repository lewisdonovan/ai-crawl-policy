// Weekly check against ai-robots-txt/ai.robots.txt.
// Fetches the upstream list, extracts User-agent tokens, and appends any
// token not already in src/data/bots.json as an "unreviewed" entry so a
// human can fill in vendor/purpose before the PR merges. No network in tests.
import { readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';

export const UPSTREAM = 'https://raw.githubusercontent.com/ai-robots-txt/ai.robots.txt/main/ai.robots.txt';
const DATA = new URL('../src/data/bots.json', import.meta.url);

export function extractUserAgents(text) {
  const seen = new Set(); const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^User-agent:\s*(\S+)/i);
    if (m && m[1] !== '*' && !seen.has(m[1].toLowerCase())) { seen.add(m[1].toLowerCase()); out.push(m[1]); }
  }
  return out;
}

export function diffBots(known, upstream) {
  const knownLower = new Set(known.map((b) => b.userAgent.toLowerCase()));
  return upstream.filter((ua) => !knownLower.has(ua.toLowerCase()));
}

export function unreviewedEntry(userAgent) {
  return { name: userAgent, userAgent, vendor: 'Unknown', purpose: 'other', source: UPSTREAM, status: 'unreviewed' };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const text = await (await fetch(UPSTREAM)).text();
  const known = JSON.parse(await readFile(DATA, 'utf8'));
  const added = diffBots(known, extractUserAgents(text)).map(unreviewedEntry).sort((a, b) => a.userAgent.localeCompare(b.userAgent));
  if (!added.length) { console.log('bots.json is up to date'); process.exit(0); }
  await writeFile(DATA, JSON.stringify([...known, ...added], null, 2) + '\n');
  console.log(`Added ${added.length} unreviewed bot(s): ${added.map((b) => b.userAgent).join(', ')}`);
}
