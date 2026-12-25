export type Severity = 'error' | 'warning' | 'info';
export interface Diagnostic { severity: Severity; message: string; line?: number; }
export type SignalName = 'search' | 'ai-input' | 'ai-train';
export type SignalValue = 'yes' | 'no';
export type ContentSignals = Partial<Record<SignalName, SignalValue>>;
export interface RobotsRule { type: 'allow' | 'disallow'; path: string; line: number; }
export interface RobotsGroup {
  userAgents: string[]; rules: RobotsRule[]; crawlDelay?: number; signals?: ContentSignals;
  license?: string; line: number;
}
export interface ParsedRobots {
  groups: RobotsGroup[]; sitemaps: string[]; host?: string;
  diagnostics: Diagnostic[]; raw: string;
}
export type BotPurpose = 'training' | 'search' | 'user-fetch' | 'other';
export interface BotInfo {
  name: string; userAgent: string; vendor: string; purpose: BotPurpose; source: string;
  status?: 'active' | 'unreviewed';
}
export interface CustomRule {
  userAgents: string[]; allow?: string[]; disallow?: string[]; signals?: ContentSignals;
  crawlDelay?: number; license?: string;
}
export type PresetName = 'open' | 'search-only' | 'no-training';
export interface GenerateOptions {
  preset?: PresetName; rules?: CustomRule[]; license?: string; signals?: ContentSignals;
  sitemaps?: string[]; bots?: BotInfo[];
}
export interface LlmsDiagnostic extends Diagnostic { code: string; }
export interface LlmsLintResult { valid: boolean; diagnostics: LlmsDiagnostic[]; title?: string; }
