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
export async function generateWorkspaceDigest(
  services: {
    drive: DriveService;
    sheets: SheetsService;
    gmail: GmailService;
    calendar: CalendarService;
  },
  options: DailyDigestOptions = {},
): Promise<DailyDigestResult> {
  const generatedAt = new Date().toISOString();

  const [events, emails, driveResult] = await Promise.all([
    services.calendar.listEvents({
      calendarId: options.calendarId ?? 'primary',
      maxResults: options.maxEvents ?? 5,
    }),
    services.gmail.listMessagesWithDetails({
      query: options.gmailQuery ?? 'in:inbox',
      maxResults: options.maxEmails ?? 5,
    }),
    services.drive.listFiles({
      query: options.driveQuery,
      pageSize: options.maxFiles ?? 5,
    }),
  ]);

  const result: DailyDigestResult = {
    generatedAt,
    events,
    emails,
    files: driveResult.files,
  };

  if (options.logToSpreadsheetId) {
    const range = options.logRange ?? 'Log!A:D';
    const appendRes = await services.sheets.appendRows(options.logToSpreadsheetId, range, [
      [generatedAt, events.length, emails.length, driveResult.files.length],
    ]);
    result.loggedRowToSheet = {
      spreadsheetId: options.logToSpreadsheetId,
      updatedRange: appendRes.updates.updatedRange,
    };
  }

  return result;
}
