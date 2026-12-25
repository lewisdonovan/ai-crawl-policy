import type { ContentSignals, Diagnostic, SignalName, SignalValue } from './types.js';

export const SIGNAL_NAMES: readonly SignalName[] = ['search', 'ai-input', 'ai-train'];

export function parseContentSignal(value: string, line?: number): { signals: ContentSignals; diagnostics: Diagnostic[] } {
  const signals: ContentSignals = {}; const diagnostics: Diagnostic[] = [];
  for (const part of value.split(',')) {
    const trimmed = part.trim(); if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) { diagnostics.push({ severity: 'error', line, message: `Malformed Content-Signal entry "${trimmed}": expected key=yes|no` }); continue; }
    const key = trimmed.slice(0, eq).trim().toLowerCase() as SignalName;
    const val = trimmed.slice(eq + 1).trim().toLowerCase();
    if (!SIGNAL_NAMES.includes(key)) { diagnostics.push({ severity: 'warning', line, message: `Unknown Content-Signal "${key}"; known signals: ${SIGNAL_NAMES.join(', ')}` }); continue; }
    if (val !== 'yes' && val !== 'no') { diagnostics.push({ severity: 'error', line, message: `Invalid Content-Signal value "${val}" for "${key}": expected yes or no` }); continue; }
    if (key in signals) diagnostics.push({ severity: 'warning', line, message: `Duplicate Content-Signal "${key}"; last value wins` });
    signals[key] = val as SignalValue;
  }
  return { signals, diagnostics };
}

export function formatContentSignal(signals: ContentSignals): string {
  return SIGNAL_NAMES.filter((k) => k in signals).map((k) => `${k}=${signals[k]}`).join(', ');
}

export function validateSignals(signals: ContentSignals | undefined, line?: number): Diagnostic[] {
  if (!signals) return [{ severity: 'warning', line, message: 'No Content-Signal declared; AI crawlers get no explicit guidance' }];
  const d: Diagnostic[] = [];
  for (const k of SIGNAL_NAMES) if (!(k in signals)) d.push({ severity: 'warning', line, message: `Content-Signal missing "${k}"; treat unspecified signals as not granted` });
  return d;
}
