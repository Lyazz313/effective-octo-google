/**
 * Orkestrasi lintas layanan Google Workspace ("Octo Digest"):
 * Menggabungkan agenda Calendar, pesan Gmail, file terbaru Drive, dan opsional mencatat ringkasan ke Google Sheets.
 */
export async function generateWorkspaceDigest(services, options = {}) {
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
    const result = {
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
//# sourceMappingURL=digest.js.map