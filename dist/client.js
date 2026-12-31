import { createTokenProvider } from "./auth/index.js";
import { loadConfig, loadEnvFile } from "./config.js";
import { MockWorkspaceTransport } from "./demo/mock-transport.js";
import { FetchHttpTransport } from "./http/client.js";
import { CalendarService } from "./services/calendar.js";
import { DriveService } from "./services/drive.js";
import { GmailService } from "./services/gmail.js";
import { SheetsService } from "./services/sheets.js";
import { generateWorkspaceDigest } from "./workflows/digest.js";
/**
 * Factory utama untuk membuat client terpadu Google Workspace (Drive, Sheets, Gmail, Calendar).
 */
export function createWorkspaceClient(options = {}) {
    if (options.loadEnv ?? true) {
        loadEnvFile();
    }
    const config = loadConfig(options.config);
    const auth = options.tokenProvider ?? createTokenProvider(config, options.fetchImpl);
    const transport = options.transport ??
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
            generateDailyDigest: (digestOptions) => generateWorkspaceDigest({ drive, sheets, gmail, calendar }, digestOptions),
        },
    };
}
//# sourceMappingURL=client.js.map