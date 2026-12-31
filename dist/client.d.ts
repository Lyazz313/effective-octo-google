import type { TokenProvider } from './auth/types.ts';
import type { OctoConfig, OctoMode } from './config.ts';
import type { HttpTransport } from './http/client.ts';
import { CalendarService } from './services/calendar.ts';
import { DriveService } from './services/drive.ts';
import { GmailService } from './services/gmail.ts';
import { SheetsService } from './services/sheets.ts';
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
export declare function createWorkspaceClient(options?: WorkspaceClientOptions): WorkspaceClient;
//# sourceMappingURL=client.d.ts.map