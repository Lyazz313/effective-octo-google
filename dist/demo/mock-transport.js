import { OctoError } from "../errors.js";
/**
 * Transport simulasi Google Workspace in-memory untuk mode `--demo` dan pengujian tanpa internet.
 */
export class MockWorkspaceTransport {
    files;
    spreadsheets;
    messages;
    calendars;
    events;
    sequence = 100;
    constructor() {
        const now = Date.now();
        const inTwoHours = new Date(now + 2 * 3600_000).toISOString();
        const inThreeHours = new Date(now + 3 * 3600_000).toISOString();
        const tomorrowStart = new Date(now + 24 * 3600_000).toISOString();
        const tomorrowEnd = new Date(now + 25 * 3600_000).toISOString();
        this.files = [
            {
                id: 'drv-file-001',
                name: 'Roadmap Q4 Produk Octo.docx',
                mimeType: 'application/vnd.google-apps.document',
                modifiedTime: new Date(now - 3600_000).toISOString(),
                size: '48210',
                webViewLink: 'https://drive.google.com/file/d/drv-file-001/view',
            },
            {
                id: 'drv-file-002',
                name: 'Tracker Operasional Tim',
                mimeType: 'application/vnd.google-apps.spreadsheet',
                modifiedTime: new Date(now - 7200_000).toISOString(),
                webViewLink: 'https://docs.google.com/spreadsheets/d/demo-sheet-001',
            },
            {
                id: 'drv-folder-001',
                name: 'Arsip Dokumen Workspace',
                mimeType: 'application/vnd.google-apps.folder',
                modifiedTime: new Date(now - 86_400_000).toISOString(),
                webViewLink: 'https://drive.google.com/drive/folders/drv-folder-001',
            },
        ];
        this.spreadsheets = new Map([
            [
                'demo-sheet-001',
                {
                    spreadsheetId: 'demo-sheet-001',
                    spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/demo-sheet-001',
                    properties: {
                        title: 'Tracker Operasional Tim',
                        locale: 'id_ID',
                        timeZone: 'Asia/Jakarta',
                    },
                    sheets: [
                        { properties: { sheetId: 0, title: 'Tasks', index: 0 } },
                        { properties: { sheetId: 1, title: 'Log', index: 1 } },
                    ],
                    ranges: {
                        'Tasks!A1:D4': [
                            ['ID', 'Tugas', 'PIC', 'Status'],
                            ['OCT-1', 'Setup OAuth2 PKCE', 'Raka', 'Selesai'],
                            ['OCT-2', 'Integrasi Sheets Sync', 'Dina', 'Berjalan'],
                            ['OCT-3', 'Review Dokumentasi API', 'Bima', 'Menunggu'],
                        ],
                        'Log!A:D': [['Timestamp', 'Agenda', 'Email', 'File']],
                    },
                },
            ],
        ]);
        this.messages = [
            {
                id: 'msg-demo-001',
                threadId: 'thr-demo-001',
                labelIds: ['INBOX', 'UNREAD'],
                snippet: 'Halo tim, mohon konfirmasi jadwal sprint review untuk integrasi Workspace minggu ini.',
                payload: {
                    mimeType: 'text/plain',
                    headers: [
                        { name: 'From', value: 'nadia@workspace-demo.id' },
                        { name: 'To', value: 'tim@workspace-demo.id' },
                        { name: 'Subject', value: 'Konfirmasi Jadwal Sprint Review Workspace' },
                        { name: 'Date', value: new Date(now - 1800_000).toUTCString() },
                    ],
                },
            },
            {
                id: 'msg-demo-002',
                threadId: 'thr-demo-002',
                labelIds: ['INBOX'],
                snippet: 'Ringkasan laporan mingguan sudah diunggah ke folder Arsip Dokumen Workspace.',
                payload: {
                    mimeType: 'text/plain',
                    headers: [
                        { name: 'From', value: 'finance-bot@workspace-demo.id' },
                        { name: 'To', value: 'tim@workspace-demo.id' },
                        { name: 'Subject', value: 'Laporan Mingguan Siap Ditinjau' },
                        { name: 'Date', value: new Date(now - 14_400_000).toUTCString() },
                    ],
                },
            },
        ];
        this.calendars = [
            {
                id: 'primary',
                summary: 'Kalender Utama Workspace (Demo)',
                timeZone: 'Asia/Jakarta',
                primary: true,
            },
        ];
        this.events = [
            {
                id: 'evt-demo-001',
                status: 'confirmed',
                summary: 'Standup Harian Tim Integrasi',
                location: 'Google Meet',
                start: { dateTime: inTwoHours, timeZone: 'Asia/Jakarta' },
                end: { dateTime: inThreeHours, timeZone: 'Asia/Jakarta' },
                htmlLink: 'https://calendar.google.com/event?eid=evt-demo-001',
            },
            {
                id: 'evt-demo-002',
                status: 'confirmed',
                summary: 'Demo Otomasi Drive & Sheets ke Klien',
                location: 'Ruang Rapat Garuda / Meet',
                start: { dateTime: tomorrowStart, timeZone: 'Asia/Jakarta' },
                end: { dateTime: tomorrowEnd, timeZone: 'Asia/Jakarta' },
                htmlLink: 'https://calendar.google.com/event?eid=evt-demo-002',
            },
        ];
    }
    nextId(prefix) {
        this.sequence += 1;
        return `${prefix}-${this.sequence}`;
    }
    async request(req) {
        const url = new URL(req.url);
        const pathname = url.pathname;
        const method = req.method;
        // 1. Google Drive v3
        if (url.hostname === 'www.googleapis.com' && pathname.startsWith('/drive/v3/files')) {
            return this.handleDrive(method, pathname, req);
        }
        if (url.hostname === 'www.googleapis.com' && pathname === '/upload/drive/v3/files' && method === 'POST') {
            return this.handleDriveUpload(req);
        }
        // 2. Google Sheets v4
        if (url.hostname === 'sheets.googleapis.com' && pathname.startsWith('/v4/spreadsheets')) {
            return this.handleSheets(method, pathname, req);
        }
        // 3. Gmail v1
        if (url.hostname === 'gmail.googleapis.com' && pathname.startsWith('/gmail/v1/users/me/messages')) {
            return this.handleGmail(method, pathname, req);
        }
        // 4. Google Calendar v3
        if (url.hostname === 'www.googleapis.com' && pathname.startsWith('/calendar/v3')) {
            return this.handleCalendar(method, pathname, req);
        }
        throw new OctoError(`Endpoint demo belum didukung: ${method} ${req.url}`, {
            code: 'HTTP_ERROR',
            statusCode: 404,
            endpoint: req.url,
        });
    }
    handleDrive(method, pathname, req) {
        if (pathname === '/drive/v3/files' && method === 'GET') {
            const q = typeof req.query?.['q'] === 'string' ? req.query['q'].toLowerCase() : undefined;
            const pageSize = Number(req.query?.['pageSize'] ?? 20);
            let filtered = [...this.files];
            if (q) {
                const nameMatch = q.match(/name\s+contains\s+'([^']+)'/i);
                const term = nameMatch?.[1]?.toLowerCase() ?? q;
                filtered = filtered.filter((f) => f.name.toLowerCase().includes(term));
            }
            return {
                status: 200,
                headers: { 'content-type': 'application/json' },
                data: { files: filtered.slice(0, pageSize) },
            };
        }
        if (pathname === '/drive/v3/files' && method === 'POST') {
            const body = (req.body ?? {});
            const created = {
                id: this.nextId('drv-demo'),
                name: body.name ?? 'Folder Baru',
                mimeType: body.mimeType ?? 'application/vnd.google-apps.folder',
                modifiedTime: new Date().toISOString(),
                parents: body.parents,
                webViewLink: 'https://drive.google.com/drive/folders/demo',
            };
            this.files.unshift(created);
            return { status: 200, headers: {}, data: created };
        }
        const fileId = decodeURIComponent(pathname.replace('/drive/v3/files/', ''));
        const idx = this.files.findIndex((f) => f.id === fileId);
        if (idx === -1) {
            throw new OctoError(`File Drive '${fileId}' tidak ditemukan di mode demo.`, {
                code: 'HTTP_ERROR',
                statusCode: 404,
            });
        }
        if (method === 'GET') {
            return { status: 200, headers: {}, data: this.files[idx] };
        }
        if (method === 'DELETE') {
            this.files.splice(idx, 1);
            return { status: 204, headers: {}, data: undefined };
        }
        throw new OctoError(`Method Drive tidak didukung: ${method}`, { code: 'HTTP_ERROR', statusCode: 405 });
    }
    handleDriveUpload(req) {
        const raw = req.rawBody ?? '';
        const jsonMatch = raw.match(/Content-Type:\s*application\/json[^\r\n]*\r\n\r\n([^\r\n]+)/i);
        const meta = jsonMatch?.[1] ? JSON.parse(jsonMatch[1]) : {};
        const created = {
            id: this.nextId('drv-upload'),
            name: meta.name ?? 'untitled.txt',
            mimeType: meta.mimeType ?? 'text/plain',
            modifiedTime: new Date().toISOString(),
            size: String(Buffer.byteLength(raw, 'utf8')),
            webViewLink: 'https://drive.google.com/file/d/demo-upload/view',
        };
        this.files.unshift(created);
        return { status: 200, headers: {}, data: created };
    }
    handleSheets(method, pathname, req) {
        if (pathname === '/v4/spreadsheets' && method === 'POST') {
            const body = (req.body ?? {});
            const id = this.nextId('demo-sheet');
            const sheetTitles = body.sheets?.map((s) => s.properties?.title ?? 'Sheet1') ?? ['Sheet1'];
            const created = {
                spreadsheetId: id,
                spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${id}`,
                properties: {
                    title: body.properties?.title ?? 'Spreadsheet Baru',
                    locale: 'id_ID',
                    timeZone: 'Asia/Jakarta',
                },
                sheets: sheetTitles.map((title, index) => ({
                    properties: { sheetId: index, title, index },
                })),
                ranges: {},
            };
            this.spreadsheets.set(id, created);
            return { status: 200, headers: {}, data: created };
        }
        const rest = pathname.replace('/v4/spreadsheets/', '');
        const parts = rest.split('/');
        const spreadsheetId = decodeURIComponent(parts[0] ?? '');
        const sheet = this.spreadsheets.get(spreadsheetId);
        if (!sheet) {
            throw new OctoError(`Spreadsheet '${spreadsheetId}' tidak ditemukan (coba 'demo-sheet-001').`, {
                code: 'HTTP_ERROR',
                statusCode: 404,
            });
        }
        if (parts.length === 1 && method === 'GET') {
            return { status: 200, headers: {}, data: sheet };
        }
        if (parts[1] === 'values' && parts[2]) {
            const rawRange = decodeURIComponent(parts[2]);
            if (rawRange.endsWith(':append') && method === 'POST') {
                const targetRange = rawRange.slice(0, -':append'.length);
                const body = (req.body ?? {});
                const rows = body.values ?? [];
                const existing = sheet.ranges[targetRange] ?? [];
                sheet.ranges[targetRange] = [...existing, ...rows];
                const cellCount = rows.reduce((acc, row) => acc + row.length, 0);
                return {
                    status: 200,
                    headers: {},
                    data: {
                        spreadsheetId,
                        tableRange: targetRange,
                        updates: {
                            spreadsheetId,
                            updatedRange: targetRange,
                            updatedRows: rows.length,
                            updatedColumns: rows[0]?.length ?? 0,
                            updatedCells: cellCount,
                        },
                    },
                };
            }
            if (method === 'GET') {
                return {
                    status: 200,
                    headers: {},
                    data: {
                        range: rawRange,
                        majorDimension: 'ROWS',
                        values: sheet.ranges[rawRange] ?? [],
                    },
                };
            }
            if (method === 'PUT') {
                const body = (req.body ?? {});
                const rows = body.values ?? [];
                sheet.ranges[rawRange] = rows;
                const cellCount = rows.reduce((acc, row) => acc + row.length, 0);
                return {
                    status: 200,
                    headers: {},
                    data: {
                        spreadsheetId,
                        updatedRange: rawRange,
                        updatedRows: rows.length,
                        updatedColumns: rows[0]?.length ?? 0,
                        updatedCells: cellCount,
                    },
                };
            }
        }
        throw new OctoError(`Operasi Sheets tidak didukung: ${method} ${pathname}`, {
            code: 'HTTP_ERROR',
            statusCode: 400,
        });
    }
    handleGmail(method, pathname, req) {
        if (pathname === '/gmail/v1/users/me/messages' && method === 'GET') {
            const q = typeof req.query?.['q'] === 'string' ? req.query['q'].toLowerCase() : undefined;
            const maxResults = Number(req.query?.['maxResults'] ?? 10);
            let list = [...this.messages];
            if (q && q !== 'in:inbox') {
                list = list.filter((m) => {
                    const text = JSON.stringify(m).toLowerCase();
                    return text.includes(q);
                });
            }
            return {
                status: 200,
                headers: {},
                data: {
                    messages: list.slice(0, maxResults).map((m) => ({ id: m.id, threadId: m.threadId })),
                },
            };
        }
        if (pathname === '/gmail/v1/users/me/messages/send' && method === 'POST') {
            const body = (req.body ?? {});
            const decoded = body.raw ? Buffer.from(body.raw, 'base64url').toString('utf8') : '';
            const subjectMatch = decoded.match(/^Subject:\s*(.+)$/im);
            const toMatch = decoded.match(/^To:\s*(.+)$/im);
            const id = this.nextId('msg-sent');
            const threadId = this.nextId('thr-sent');
            this.messages.unshift({
                id,
                threadId,
                labelIds: ['SENT'],
                snippet: decoded.split(/\r?\n\r?\n/).slice(1).join('\n').slice(0, 120),
                payload: {
                    headers: [
                        { name: 'From', value: 'me@workspace-demo.id' },
                        { name: 'To', value: toMatch?.[1]?.trim() ?? '' },
                        { name: 'Subject', value: subjectMatch?.[1]?.trim() ?? '(Terkirim)' },
                        { name: 'Date', value: new Date().toUTCString() },
                    ],
                },
            });
            return { status: 200, headers: {}, data: { id, threadId } };
        }
        const messageId = decodeURIComponent(pathname.replace('/gmail/v1/users/me/messages/', ''));
        const found = this.messages.find((m) => m.id === messageId);
        if (!found) {
            throw new OctoError(`Pesan Gmail '${messageId}' tidak ditemukan.`, {
                code: 'HTTP_ERROR',
                statusCode: 404,
            });
        }
        return { status: 200, headers: {}, data: found };
    }
    handleCalendar(method, pathname, req) {
        if (pathname === '/calendar/v3/users/me/calendarList' && method === 'GET') {
            return { status: 200, headers: {}, data: { items: this.calendars } };
        }
        const eventsMatch = pathname.match(/^\/calendar\/v3\/calendars\/([^/]+)\/events(?:\/([^/]+))?$/);
        if (eventsMatch) {
            const eventId = eventsMatch[2] ? decodeURIComponent(eventsMatch[2]) : undefined;
            if (!eventId && method === 'GET') {
                const maxResults = Number(req.query?.['maxResults'] ?? 15);
                const q = typeof req.query?.['q'] === 'string' ? req.query['q'].toLowerCase() : undefined;
                let items = [...this.events];
                if (q) {
                    items = items.filter((e) => (e.summary ?? '').toLowerCase().includes(q));
                }
                return { status: 200, headers: {}, data: { items: items.slice(0, maxResults) } };
            }
            if (!eventId && method === 'POST') {
                const body = (req.body ?? {});
                const id = this.nextId('evt-demo');
                const created = {
                    id,
                    status: 'confirmed',
                    summary: body.summary ?? 'Agenda Baru',
                    description: body.description,
                    location: body.location,
                    start: body.start ?? { dateTime: new Date().toISOString() },
                    end: body.end ?? { dateTime: new Date(Date.now() + 3600_000).toISOString() },
                    attendees: body.attendees,
                    htmlLink: `https://calendar.google.com/event?eid=${id}`,
                };
                this.events.push(created);
                return { status: 200, headers: {}, data: created };
            }
            if (eventId && method === 'DELETE') {
                const idx = this.events.findIndex((e) => e.id === eventId);
                if (idx === -1) {
                    throw new OctoError(`Event '${eventId}' tidak ditemukan.`, {
                        code: 'HTTP_ERROR',
                        statusCode: 404,
                    });
                }
                this.events.splice(idx, 1);
                return { status: 204, headers: {}, data: undefined };
            }
        }
        throw new OctoError(`Operasi Calendar tidak didukung: ${method} ${pathname}`, {
            code: 'HTTP_ERROR',
            statusCode: 400,
        });
    }
}
//# sourceMappingURL=mock-transport.js.map