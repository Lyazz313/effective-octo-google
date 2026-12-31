import type { HttpRequest, HttpResponse, HttpTransport } from '../http/client.ts';
/**
 * Transport simulasi Google Workspace in-memory untuk mode `--demo` dan pengujian tanpa internet.
 */
export declare class MockWorkspaceTransport implements HttpTransport {
    private readonly files;
    private readonly spreadsheets;
    private readonly messages;
    private readonly calendars;
    private readonly events;
    private sequence;
    constructor();
    private nextId;
    request<T = unknown>(req: HttpRequest): Promise<HttpResponse<T>>;
    private handleDrive;
    private handleDriveUpload;
    private handleSheets;
    private handleGmail;
    private handleCalendar;
}
//# sourceMappingURL=mock-transport.d.ts.map