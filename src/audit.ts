import type { BotInfo, Diagnostic, ParsedRobots } from './types.js';
import { BOTS } from './bots.js';
import { parseRobots, isAllowed, effectiveSignals } from './parse.js';
import { lintLlmsTxt } from './llms.js';

export type FetchLike = (url: string, init?: { headers?: Record<string, string> }) => Promise<{ status: number; text(): Promise<string> }>;
export interface BotAudit { bot: BotInfo; allowed: boolean; signals?: Record<string, string>; }
export interface AuditResult { url: string; robotsStatus: number; llmsStatus: number; pass: boolean; diagnostics: Diagnostic[]; llmsDiagnostics: ReturnType<typeof lintLlmsTxt>['diagnostics']; bots: BotAudit[]; }

export async function auditSite(site: string, fetchFn: FetchLike = fetch as unknown as FetchLike, bots: BotInfo[] = BOTS): Promise<AuditResult> {
  const base = site.replace(/\/$/, '');
  let robotsStatus = 0; let robotsText = ''; const diagnostics: Diagnostic[] = [];
  try { const res = await fetchFn(`${base}/robots.txt`); robotsStatus = res.status; if (res.status === 200) robotsText = await res.text(); else diagnostics.push({ severity: 'error', message: `robots.txt returned HTTP ${res.status}` }); }
  catch (e) { diagnostics.push({ severity: 'error', message: `Failed to fetch robots.txt: ${e instanceof Error ? e.message : String(e)}` }); }
  let llmsStatus = 0; let llmsDiagnostics: AuditResult['llmsDiagnostics'] = [];
  try { const res = await fetchFn(`${base}/llms.txt`); llmsStatus = res.status; if (res.status === 200) llmsDiagnostics = lintLlmsTxt(await res.text()).diagnostics; else diagnostics.push({ severity: 'warning', message: `llms.txt returned HTTP ${res.status} (optional but recommended)` }); }
  catch (e) { diagnostics.push({ severity: 'warning', message: `Failed to fetch llms.txt: ${e instanceof Error ? e.message : String(e)}` }); }
  let parsed: ParsedRobots | null = null;
  if (robotsText) { parsed = parseRobots(robotsText); diagnostics.push(...parsed.diagnostics); }
  const botRows: BotAudit[] = bots.map((bot) => ({ bot, allowed: parsed ? isAllowed(parsed, bot.userAgent, '/') : true, signals: parsed ? (effectiveSignals(parsed, bot.userAgent) as Record<string, string> | undefined) : undefined }));
  const pass = robotsStatus === 200 && !diagnostics.some((d) => d.severity === 'error');
  return { url: base, robotsStatus, llmsStatus, pass, diagnostics, llmsDiagnostics, bots: botRows };
}

export function formatAuditTable(result: AuditResult): string {
  const rows = result.bots.map((r) => [r.bot.userAgent, r.bot.vendor, r.bot.purpose, r.allowed ? 'allow' : 'disallow', r.signals ? Object.entries(r.signals).map(([k, v]) => `${k}=${v}`).join(', ') : '-'].join(' | '));
  return [`Audit ${result.url} — ${result.pass ? 'PASS' : 'FAIL'}`, `robots.txt HTTP ${result.robotsStatus} | llms.txt HTTP ${result.llmsStatus}`, '', 'Bot | Vendor | Purpose | / | Content-Signal', ...rows, '', ...result.diagnostics.map((d) => `[${d.severity}] ${d.message}`), ...result.llmsDiagnostics.map((d) => `[llms:${d.severity}] ${d.message}`)].filter(Boolean).join('\n');
}
