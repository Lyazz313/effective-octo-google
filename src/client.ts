import { createTokenProvider } from './auth/index.ts';
import type { TokenProvider } from './auth/types.ts';
import { loadConfig, loadEnvFile } from './config.ts';
import type { OctoConfig, OctoMode } from './config.ts';
import { MockWorkspaceTransport } from './demo/mock-transport.ts';
import { FetchHttpTransport } from './http/client.ts';
import type { HttpTransport } from './http/client.ts';
import { CalendarService } from './services/calendar.ts';
import { DriveService } from './services/drive.ts';
import { GmailService } from './services/gmail.ts';
import { SheetsService } from './services/sheets.ts';
import { generateWorkspaceDigest } from './workflows/digest.ts';
import type { DailyDigestOptions, DailyDigestResult } from './workflows/digest.ts';

export interface WorkspaceClientOptions {
  config?: Partial<OctoConfig>;
  loadEnv?: boolean;
  transport?: HttpTransport;
  tokenProvider?: TokenProvider;
  fetchImpl?: typeof fetch;
}

export interface WorkspaceClient {
  readonly mode: OctoMode;
  readonly config: OctoConfig;
  readonly auth: TokenProvider;
  readonly transport: HttpTransport;
  readonly drive: DriveService;
  readonly sheets: SheetsService;
  readonly gmail: GmailService;
  readonly calendar: CalendarService;
  readonly workflows: {
    generateDailyDigest: (options?: DailyDigestOptions) => Promise<DailyDigestResult>;
  };
}

/**
 * Factory utama untuk membuat client terpadu Google Workspace (Drive, Sheets, Gmail, Calendar).
 */
export function createWorkspaceClient(options: WorkspaceClientOptions = {}): WorkspaceClient {
  if (options.loadEnv ?? true) {
    loadEnvFile();
  }

  const config = loadConfig(options.config);
  const auth = options.tokenProvider ?? createTokenProvider(config, options.fetchImpl);

  const transport =
    options.transport ??
    (config.mode === 'demo'
      ? new MockWorkspaceTransport()
      : new FetchHttpTransport({
          tokenProvider: auth,
          timeoutMs: config.timeoutMs,
          fetchImpl: options.fetchImpl,
        }));

  const drive = new DriveService(transport);
  const sheets = new SheetsService(transport);
  const gmail = new GmailService(transport);
  const calendar = new CalendarService(transport);

  return {
    mode: config.mode,
    config,
    auth,
    transport,
    drive,
    sheets,
    gmail,
    calendar,
    workflows: {
      generateDailyDigest: (digestOptions?: DailyDigestOptions) =>
        generateWorkspaceDigest({ drive, sheets, gmail, calendar }, digestOptions),
    },
  };
}
