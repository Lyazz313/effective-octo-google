import type { CalendarEvent, CalendarService } from '../services/calendar.ts';
import type { DriveFile, DriveService } from '../services/drive.ts';
import type { GmailService, GmailSummary } from '../services/gmail.ts';
import type { SheetsService } from '../services/sheets.ts';
export interface DailyDigestOptions {
    maxFiles?: number;
    maxEmails?: number;
    maxEvents?: number;
    gmailQuery?: string;
    driveQuery?: string;
    calendarId?: string;
    logToSpreadsheetId?: string;
    logRange?: string;
}
export interface DailyDigestResult {
    generatedAt: string;
    events: CalendarEvent[];
    emails: GmailSummary[];
    files: DriveFile[];
    loggedRowToSheet?: {
        spreadsheetId: string;
        updatedRange: string;
    };
}
/**
 * Orkestrasi lintas layanan Google Workspace ("Octo Digest"):
 * Menggabungkan agenda Calendar, pesan Gmail, file terbaru Drive, dan opsional mencatat ringkasan ke Google Sheets.
 */
export declare function generateWorkspaceDigest(services: {
    drive: DriveService;
    sheets: SheetsService;
    gmail: GmailService;
    calendar: CalendarService;
}, options?: DailyDigestOptions): Promise<DailyDigestResult>;
//# sourceMappingURL=digest.d.ts.map