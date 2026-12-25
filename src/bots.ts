import botsJson from './data/bots.json' with { type: 'json' };
import type { BotInfo, BotPurpose } from './types.js';

export const BOTS: BotInfo[] = botsJson as BotInfo[];

export function botsByPurpose(purpose: BotPurpose): BotInfo[] {
  return BOTS.filter((b) => b.purpose === purpose);
}

export function findBot(userAgent: string): BotInfo | undefined {
  const token = userAgent.split(/[\s/]/, 1)[0]?.toLowerCase() ?? '';
  return BOTS.find((b) => b.userAgent.toLowerCase() === token);
}

export function botUserAgents(purpose?: BotPurpose): string[] {
  return (purpose ? botsByPurpose(purpose) : BOTS).map((b) => b.userAgent);
}
