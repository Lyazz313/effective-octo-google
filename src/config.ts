import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

export type OctoMode = 'live' | 'demo';

export interface OctoConfig {
  mode: OctoMode;
  clientId: string | undefined;
  clientSecret: string | undefined;
  redirectUri: string;
  refreshToken: string | undefined;
  accessToken: string | undefined;
  serviceAccountKeyPath: string | undefined;
  impersonateEmail: string | undefined;
  tokenPath: string;
  timeoutMs: number;
  scopes: string[];
}

export const DEFAULT_WORKSPACE_SCOPES: string[] = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/calendar',
];

/**
 * Memuat file .env sederhana ke process.env tanpa menimpa variable yang sudah aktif.
 */
export function loadEnvFile(envPath = '.env'): void {
  const fullPath = resolve(process.cwd(), envPath);
  if (!existsSync(fullPath)) {
    return;
  }

  const raw = readFileSync(fullPath, 'utf8');
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const cleaned = line.startsWith('export ') ? line.slice(7).trim() : line;
    const eqIndex = cleaned.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }

    const key = cleaned.slice(0, eqIndex).trim();
    let value = cleaned.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function emptyToUndefined(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Membaca konfigurasi Google Workspace dari environment variable dan optional overrides.
 */
export function loadConfig(overrides: Partial<OctoConfig> = {}): OctoConfig {
  const rawMode = (overrides.mode ?? process.env['OCTO_MODE'] ?? 'live').toLowerCase();
  const mode: OctoMode = rawMode === 'demo' ? 'demo' : 'live';

  const parsedTimeout = Number(process.env['OCTO_TIMEOUT_MS'] ?? '15000');
  const timeoutMs =
    overrides.timeoutMs ?? (Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 15000);

  return {
    mode,
    clientId: overrides.clientId ?? emptyToUndefined(process.env['GOOGLE_CLIENT_ID']),
    clientSecret: overrides.clientSecret ?? emptyToUndefined(process.env['GOOGLE_CLIENT_SECRET']),
    redirectUri:
      overrides.redirectUri ??
      emptyToUndefined(process.env['GOOGLE_REDIRECT_URI']) ??
      'http://127.0.0.1:8787/oauth2callback',
    refreshToken: overrides.refreshToken ?? emptyToUndefined(process.env['GOOGLE_REFRESH_TOKEN']),
    accessToken: overrides.accessToken ?? emptyToUndefined(process.env['GOOGLE_ACCESS_TOKEN']),
    serviceAccountKeyPath:
      overrides.serviceAccountKeyPath ?? emptyToUndefined(process.env['GOOGLE_SERVICE_ACCOUNT_KEY_PATH']),
    impersonateEmail:
      overrides.impersonateEmail ?? emptyToUndefined(process.env['GOOGLE_IMPERSONATE_EMAIL']),
    tokenPath: overrides.tokenPath ?? emptyToUndefined(process.env['OCTO_TOKEN_PATH']) ?? '.octo-tokens.json',
    timeoutMs,
    scopes: overrides.scopes ?? [...DEFAULT_WORKSPACE_SCOPES],
  };
}
