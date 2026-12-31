#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { OAuth2TokenProvider, TokenStore, createPkcePair } from "./auth/index.js";
import { createWorkspaceClient } from "./client.js";
import { OctoError } from "./errors.js";
const CLI_VERSION = '1.0.0';
const DEFAULT_IO = {
    stdout: (line) => console.log(line),
    stderr: (line) => console.error(line),
};
function printHelp(io) {
    io.stdout(`effective-google-octo (octo) v${CLI_VERSION}
CLI & SDK modular untuk integrasi Google Workspace (Drive, Sheets, Gmail, Calendar).

Penggunaan:
  octo <layanan> <aksi> [argumen] [opsi]

Layanan & Perintah:
  doctor                          Periksa konfigurasi, Node.js, dan status autentikasi
  auth status                     Lihat strategi autentikasi yang aktif
  auth url                        Cetak URL otorisasi OAuth2 (PKCE)
  auth login                      Login interaktif OAuth2 melalui browser lokal
  auth logout                     Hapus token OAuth2 tersimpan (.octo-tokens.json)

  drive list                      Daftar file terbaru di Google Drive
  drive mkdir <nama>              Buat folder baru di Google Drive
  drive upload <nama>             Unggah file teks ke Google Drive (--content "...")

  sheets read <id> <range>        Baca nilai sel (contoh: demo-sheet-001 "Tasks!A1:D4")
  sheets append <id> <range>      Tambah baris baru (--values '[["A","B"]]')
  sheets create <judul>           Buat spreadsheet baru

  gmail list                      Daftar email terbaru (--query "in:inbox")
  gmail read <messageId>          Baca detail metadata pesan Gmail
  gmail send                      Kirim email (--to, --subject, --body)

  calendar list                   Daftar agenda mendatang
  calendar create                 Buat agenda baru (--summary, --start, --end)

  digest                          Ringkasan lintas Drive, Gmail, & Calendar
                                  (--sheet <id> --range "Log!A:D" untuk log ke Sheets)

Opsi Global:
  --demo                          Jalankan dengan simulator lokal (tanpa kredensial GCP)
  --json                          Tampilkan output dalam format JSON
  -h, --help                      Tampilkan bantuan ini
  -v, --version                   Tampilkan versi CLI

Contoh Cepat:
  octo digest --demo
  octo drive list --demo --json
  octo sheets read demo-sheet-001 "Tasks!A1:D4" --demo`);
}
function extractGlobalFlags(argv) {
    const rest = [];
    let demo = false;
    let json = false;
    let help = false;
    let version = false;
    for (const arg of argv) {
        if (arg === '--demo') {
            demo = true;
        }
        else if (arg === '--json') {
            json = true;
        }
        else if (arg === '--help' || arg === '-h') {
            help = true;
        }
        else if (arg === '--version' || arg === '-v') {
            version = true;
        }
        else {
            rest.push(arg);
        }
    }
    return { demo, json, help, version, rest };
}
function printOutput(io, jsonMode, data, humanText) {
    if (jsonMode) {
        io.stdout(JSON.stringify(data, null, 2));
    }
    else {
        io.stdout(humanText);
    }
}
async function handleDoctor(client, jsonMode, io) {
    const authStatus = await client.auth.getStatus();
    const report = {
        version: CLI_VERSION,
        node: process.version,
        mode: client.mode,
        auth: authStatus,
        redirectUri: client.config.redirectUri,
        tokenPath: client.config.tokenPath,
    };
    const lines = [
        `effective-google-octo v${CLI_VERSION}`,
        `- Node.js   : ${process.version}`,
        `- Mode      : ${client.mode}`,
        `- Auth      : ${authStatus.strategy} (${authStatus.authenticated ? 'siap' : 'belum aktif'})`,
        `- Detail    : ${authStatus.details}`,
        `- TokenFile : ${client.config.tokenPath}`,
    ];
    printOutput(io, jsonMode, report, lines.join('\n'));
    return 0;
}
async function handleAuth(action, client, jsonMode, io) {
    if (!action || action === 'status') {
        const status = await client.auth.getStatus();
        printOutput(io, jsonMode, status, `[auth:${status.strategy}] ${status.details}`);
        return status.authenticated ? 0 : 1;
    }
    if (action === 'logout') {
        const store = new TokenStore(client.config.tokenPath);
        await store.clear();
        printOutput(io, jsonMode, { cleared: true, tokenPath: store.filePath }, `Token lokal dihapus: ${store.filePath}`);
        return 0;
    }
    if (action === 'url' || action === 'login') {
        if (!(client.auth instanceof OAuth2TokenProvider)) {
            throw new OctoError('Perintah auth url/login membutuhkan GOOGLE_CLIENT_ID pada konfigurasi OAuth2.', {
                code: 'CONFIG_ERROR',
                hint: 'Salin .env.example menjadi .env lalu isi GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET.',
            });
        }
        if (action === 'url') {
            const pkce = createPkcePair();
            const authUrl = client.auth.buildAuthorizationUrl(pkce);
            printOutput(io, jsonMode, { authUrl, state: pkce.state }, `Buka URL berikut di browser:\n${authUrl}`);
            return 0;
        }
        const session = await client.auth.loginInteractive();
        io.stdout('Buka URL berikut di browser untuk menyetujui akses Google Workspace:\n');
        io.stdout(session.authUrl);
        io.stdout('\nMenunggu callback OAuth2 di ' + client.config.redirectUri + ' ...');
        const tokens = await session.waitForCallback();
        printOutput(io, jsonMode, { authenticated: true, scope: tokens.scope, expiresAt: tokens.expiresAt }, 'Login berhasil! Token tersimpan di ' + client.config.tokenPath);
        return 0;
    }
    throw new OctoError(`Subperintah auth tidak dikenal: ${action}`, { code: 'VALIDATION_ERROR' });
}
async function handleDrive(action, args, client, jsonMode, io) {
    if (action === 'list') {
        const parsed = parseArgs({
            args,
            options: {
                query: { type: 'string', short: 'q' },
                limit: { type: 'string', short: 'l' },
            },
            allowPositionals: true,
        });
        const pageSize = parsed.values.limit ? Number(parsed.values.limit) : 10;
        const result = await client.drive.listFiles({ query: parsed.values.query, pageSize });
        const lines = result.files.length === 0
            ? 'Tidak ada file ditemukan.'
            : result.files.map((f) => `- [${f.id}] ${f.name} (${f.mimeType})`).join('\n');
        printOutput(io, jsonMode, result, lines);
        return 0;
    }
    if (action === 'mkdir') {
        const parsed = parseArgs({
            args,
            options: { parent: { type: 'string' } },
            allowPositionals: true,
        });
        const name = parsed.positionals[0];
        if (!name) {
            throw new OctoError('Gunakan: octo drive mkdir <nama-folder>', { code: 'VALIDATION_ERROR' });
        }
        const folder = await client.drive.createFolder(name, parsed.values.parent);
        printOutput(io, jsonMode, folder, `Folder dibuat: ${folder.name} (id: ${folder.id})`);
        return 0;
    }
    if (action === 'upload') {
        const parsed = parseArgs({
            args,
            options: {
                content: { type: 'string' },
                mime: { type: 'string' },
                parent: { type: 'string' },
            },
            allowPositionals: true,
        });
        const name = parsed.positionals[0];
        if (!name || parsed.values.content === undefined) {
            throw new OctoError('Gunakan: octo drive upload <nama-file> --content "isi file"', {
                code: 'VALIDATION_ERROR',
            });
        }
        const uploaded = await client.drive.uploadTextFile({
            name,
            content: parsed.values.content,
            mimeType: parsed.values.mime,
            parentId: parsed.values.parent,
        });
        printOutput(io, jsonMode, uploaded, `File diunggah: ${uploaded.name} (id: ${uploaded.id})`);
        return 0;
    }
    throw new OctoError(`Aksi drive tidak dikenal: ${action ?? '(kosong)'}`, { code: 'VALIDATION_ERROR' });
}
async function handleSheets(action, args, client, jsonMode, io) {
    if (action === 'read') {
        const [spreadsheetId, range] = args;
        if (!spreadsheetId || !range) {
            throw new OctoError('Gunakan: octo sheets read <spreadsheetId> <range>', { code: 'VALIDATION_ERROR' });
        }
        const result = await client.sheets.readRange(spreadsheetId, range);
        const lines = result.values.length === 0
            ? `Range ${result.range} kosong.`
            : result.values.map((row) => row.join(' | ')).join('\n');
        printOutput(io, jsonMode, result, lines);
        return 0;
    }
    if (action === 'append') {
        const parsed = parseArgs({
            args,
            options: { values: { type: 'string' } },
            allowPositionals: true,
        });
        const [spreadsheetId, range] = parsed.positionals;
        if (!spreadsheetId || !range || !parsed.values.values) {
            throw new OctoError('Gunakan: octo sheets append <spreadsheetId> <range> --values \'[["A","B"]]\'', {
                code: 'VALIDATION_ERROR',
            });
        }
        const rows = JSON.parse(parsed.values.values);
        const result = await client.sheets.appendRows(spreadsheetId, range, rows);
        printOutput(io, jsonMode, result, `Berhasil menambah ${result.updates.updatedRows} baris pada ${result.updates.updatedRange}.`);
        return 0;
    }
    if (action === 'create') {
        const parsed = parseArgs({
            args,
            options: { sheets: { type: 'string' } },
            allowPositionals: true,
        });
        const title = parsed.positionals[0];
        if (!title) {
            throw new OctoError('Gunakan: octo sheets create <judul> [--sheets "Sheet1,Log"]', {
                code: 'VALIDATION_ERROR',
            });
        }
        const sheetTitles = parsed.values.sheets
            ? parsed.values.sheets
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : undefined;
        const created = await client.sheets.createSpreadsheet(title, sheetTitles);
        printOutput(io, jsonMode, created, `Spreadsheet dibuat: ${created.properties.title} (id: ${created.spreadsheetId})`);
        return 0;
    }
    throw new OctoError(`Aksi sheets tidak dikenal: ${action ?? '(kosong)'}`, { code: 'VALIDATION_ERROR' });
}
async function handleGmail(action, args, client, jsonMode, io) {
    if (action === 'list') {
        const parsed = parseArgs({
            args,
            options: {
                query: { type: 'string', short: 'q' },
                limit: { type: 'string', short: 'l' },
            },
            allowPositionals: true,
        });
        const summaries = await client.gmail.listMessagesWithDetails({
            query: parsed.values.query,
            maxResults: parsed.values.limit ? Number(parsed.values.limit) : 10,
        });
        const lines = summaries.length === 0
            ? 'Tidak ada email ditemukan.'
            : summaries.map((m) => `- [${m.id}] ${m.subject} | Dari: ${m.from}`).join('\n');
        printOutput(io, jsonMode, summaries, lines);
        return 0;
    }
    if (action === 'read') {
        const messageId = args[0];
        if (!messageId) {
            throw new OctoError('Gunakan: octo gmail read <messageId>', { code: 'VALIDATION_ERROR' });
        }
        const msg = await client.gmail.getMessage(messageId, 'full');
        printOutput(io, jsonMode, msg, `Pesan [${msg.id}]: ${msg.snippet ?? '(tanpa cuplikan)'}`);
        return 0;
    }
    if (action === 'send') {
        const parsed = parseArgs({
            args,
            options: {
                to: { type: 'string' },
                subject: { type: 'string' },
                body: { type: 'string' },
                cc: { type: 'string' },
                html: { type: 'boolean' },
            },
            allowPositionals: true,
        });
        if (!parsed.values.to || !parsed.values.subject || parsed.values.body === undefined) {
            throw new OctoError('Gunakan: octo gmail send --to <email> --subject <judul> --body <isi>', {
                code: 'VALIDATION_ERROR',
            });
        }
        const sent = await client.gmail.sendEmail({
            to: parsed.values.to,
            subject: parsed.values.subject,
            body: parsed.values.body,
            cc: parsed.values.cc,
            isHtml: parsed.values.html,
        });
        printOutput(io, jsonMode, sent, `Email terkirim! id=${sent.id}, threadId=${sent.threadId}`);
        return 0;
    }
    throw new OctoError(`Aksi gmail tidak dikenal: ${action ?? '(kosong)'}`, { code: 'VALIDATION_ERROR' });
}
async function handleCalendar(action, args, client, jsonMode, io) {
    if (action === 'list') {
        const parsed = parseArgs({
            args,
            options: {
                limit: { type: 'string', short: 'l' },
                query: { type: 'string', short: 'q' },
            },
            allowPositionals: true,
        });
        const events = await client.calendar.listEvents({
            maxResults: parsed.values.limit ? Number(parsed.values.limit) : 10,
            query: parsed.values.query,
        });
        const lines = events.length === 0
            ? 'Tidak ada agenda mendatang.'
            : events
                .map((e) => `- [${e.id}] ${e.summary ?? '(Tanpa Judul)'} (${e.start.dateTime ?? e.start.date ?? '-'})`)
                .join('\n');
        printOutput(io, jsonMode, events, lines);
        return 0;
    }
    if (action === 'create') {
        const parsed = parseArgs({
            args,
            options: {
                summary: { type: 'string' },
                start: { type: 'string' },
                end: { type: 'string' },
                location: { type: 'string' },
                description: { type: 'string' },
            },
            allowPositionals: true,
        });
        if (!parsed.values.summary || !parsed.values.start || !parsed.values.end) {
            throw new OctoError('Gunakan: octo calendar create --summary <judul> --start <ISO> --end <ISO>', {
                code: 'VALIDATION_ERROR',
            });
        }
        const created = await client.calendar.createEvent({
            summary: parsed.values.summary,
            startIso: parsed.values.start,
            endIso: parsed.values.end,
            location: parsed.values.location,
            description: parsed.values.description,
        });
        printOutput(io, jsonMode, created, `Agenda dibuat: ${created.summary} (id: ${created.id})`);
        return 0;
    }
    throw new OctoError(`Aksi calendar tidak dikenal: ${action ?? '(kosong)'}`, { code: 'VALIDATION_ERROR' });
}
async function handleDigest(args, client, jsonMode, io) {
    const parsed = parseArgs({
        args,
        options: {
            sheet: { type: 'string' },
            range: { type: 'string' },
        },
        allowPositionals: true,
    });
    const digest = await client.workflows.generateDailyDigest({
        logToSpreadsheetId: parsed.values.sheet,
        logRange: parsed.values.range,
    });
    const lines = [
        `=== Octo Workspace Digest (${client.mode.toUpperCase()}) ===`,
        `Waktu: ${digest.generatedAt}`,
        '',
        `[Calendar] ${digest.events.length} agenda mendatang:`,
        ...digest.events.map((e) => `  - ${e.summary ?? '(Tanpa Judul)'} (${e.start.dateTime ?? e.start.date ?? '-'})`),
        '',
        `[Gmail] ${digest.emails.length} email terbaru:`,
        ...digest.emails.map((m) => `  - ${m.subject} | Dari: ${m.from}`),
        '',
        `[Drive] ${digest.files.length} file terbaru:`,
        ...digest.files.map((f) => `  - ${f.name} (${f.id})`),
    ];
    if (digest.loggedRowToSheet) {
        lines.push('', `[Sheets] Snapshot dicatat ke ${digest.loggedRowToSheet.spreadsheetId} (${digest.loggedRowToSheet.updatedRange})`);
    }
    printOutput(io, jsonMode, digest, lines.join('\n'));
    return 0;
}
/**
 * Menjalankan perintah CLI effective-google-octo secara terisolasi dan testable.
 */
export async function runCli(argv, io = DEFAULT_IO, clientOverride) {
    const { demo, json, help, version, rest } = extractGlobalFlags(argv);
    if (version) {
        io.stdout(CLI_VERSION);
        return 0;
    }
    if (help || rest.length === 0) {
        printHelp(io);
        return 0;
    }
    const [command, subcommand, ...tail] = rest;
    try {
        const client = clientOverride ??
            createWorkspaceClient({
                config: demo ? { mode: 'demo' } : undefined,
            });
        switch (command) {
            case 'doctor':
                return await handleDoctor(client, json, io);
            case 'auth':
                return await handleAuth(subcommand, client, json, io);
            case 'drive':
                return await handleDrive(subcommand, tail, client, json, io);
            case 'sheets':
                return await handleSheets(subcommand, tail, client, json, io);
            case 'gmail':
                return await handleGmail(subcommand, tail, client, json, io);
            case 'calendar':
                return await handleCalendar(subcommand, tail, client, json, io);
            case 'digest':
                return await handleDigest([subcommand, ...tail].filter((x) => Boolean(x)), client, json, io);
            default:
                throw new OctoError(`Perintah tidak dikenal: ${command}. Jalankan "octo --help" untuk melihat daftar perintah.`, {
                    code: 'VALIDATION_ERROR',
                });
        }
    }
    catch (error) {
        if (error instanceof OctoError) {
            if (json) {
                io.stderr(JSON.stringify({
                    error: error.message,
                    code: error.code,
                    statusCode: error.statusCode,
                    hint: error.hint,
                }, null, 2));
            }
            else {
                io.stderr(`[${error.code}] ${error.message}`);
                if (error.hint) {
                    io.stderr(`Saran: ${error.hint}`);
                }
            }
            return 1;
        }
        const message = error instanceof Error ? error.message : String(error);
        io.stderr(`[ERROR] ${message}`);
        return 1;
    }
}
function isMainEntrypoint() {
    const entry = process.argv[1];
    if (!entry) {
        return false;
    }
    try {
        return realpathSync(resolve(entry)) === realpathSync(fileURLToPath(import.meta.url));
    }
    catch {
        return resolve(entry) === fileURLToPath(import.meta.url);
    }
}
if (isMainEntrypoint()) {
    void runCli(process.argv.slice(2)).then((code) => {
        process.exitCode = code;
    });
}
//# sourceMappingURL=cli.js.map