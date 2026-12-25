import { readFile, writeFile } from 'node:fs/promises';
import { auditSite, formatAuditTable } from './audit.js';
import { parseRobots } from './parse.js';
import { generateRobots, PRESETS } from './generate.js';
import { lintLlmsTxt } from './llms.js';
import type { GenerateOptions, PresetName } from './types.js';

function arg(name: string, argv: string[]): string | undefined { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; }
function fail(msg: string): never { console.error(`error: ${msg}`); process.exit(2); }

async function main(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  if (cmd === 'audit') {
    const url = rest.find((a) => !a.startsWith('--')); if (!url) fail('usage: ai-crawl-policy audit <url> [--json]');
    const result = await auditSite(url);
    if (rest.includes('--json')) console.log(JSON.stringify(result, null, 2)); else console.log(formatAuditTable(result));
    return result.pass ? 0 : 1;
  }
  if (cmd === 'generate') {
    let options: GenerateOptions = {};
    const cfg = arg('config', rest);
    if (cfg) options = JSON.parse(await readFile(cfg, 'utf8')) as GenerateOptions;
    const preset = (arg('preset', rest) ?? options.preset) as PresetName | undefined;
    if (preset && !(preset in PRESETS)) fail(`unknown preset "${preset}"; use ${Object.keys(PRESETS).join(', ')}`);
    if (preset) options = { ...options, preset };
    const license = arg('license', rest); if (license) options.license = license;
    const out = arg('output', rest) ?? arg('out', rest);
    const text = generateRobots(options);
    if (out) { await writeFile(out, text); console.log(`wrote ${out}`); } else process.stdout.write(text);
    return 0;
  }
  if (cmd === 'lint') {
    const file = rest.find((a) => !a.startsWith('--')); if (!file) fail('usage: ai-crawl-policy lint <robots.txt|llms.txt> [--type robots|llms]');
    const text = await readFile(file, 'utf8');
    const type = arg('type', rest) ?? (/llms/i.test(file) ? 'llms' : 'robots');
    if (type === 'llms') { const r = lintLlmsTxt(text); for (const d of r.diagnostics) console.log(`[${d.severity}] ${d.code}: ${d.message}${d.line ? ` (line ${d.line})` : ''}`); return r.valid ? 0 : 1; }
    const p = parseRobots(text); for (const d of p.diagnostics) console.log(`[${d.severity}] ${d.message}${d.line ? ` (line ${d.line})` : ''}`);
    return p.diagnostics.some((d) => d.severity === 'error') ? 1 : 0;
  }
  if (cmd === 'check') {
    const cfgPath = arg('config', rest); if (!cfgPath) fail('usage: ai-crawl-policy check --config <file> [--robots <file>] [--llms <file>]');
    const config = JSON.parse(await readFile(cfgPath, 'utf8')) as GenerateOptions;
    const robotsPath = arg('robots', rest) ?? 'robots.txt';
    const expected = generateRobots(config);
    let actual = ''; try { actual = await readFile(robotsPath, 'utf8'); } catch { console.error(`error: robots file not found: ${robotsPath}`); return 1; }
    if (actual !== expected) { console.error(`drift: ${robotsPath} differs from config ${cfgPath} (run: ai-crawl-policy generate --config ${cfgPath} --output ${robotsPath})`); return 1; }
    const llmsPath = arg('llms', rest);
    if (llmsPath) { const r = lintLlmsTxt(await readFile(llmsPath, 'utf8')); for (const d of r.diagnostics) console.log(`[${d.severity}] ${d.code}: ${d.message}`); if (!r.valid) return 1; }
    console.log('ok: robots.txt matches config'); return 0;
  }
  console.error('usage: ai-crawl-policy <audit|generate|lint|check> ...'); return 2;
}
main(process.argv.slice(2)).then((code) => process.exit(code), (e) => { console.error(e instanceof Error ? e.message : String(e)); process.exit(2); });
