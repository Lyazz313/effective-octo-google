import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DemoTokenProvider } from '../src/auth/index.ts';
import { OctoError } from '../src/errors.ts';
import { FetchHttpTransport } from '../src/http/client.ts';
import { createWorkspaceClient } from '../src/index.ts';
import { encodeMimeMessage } from '../src/services/gmail.ts';

test('FetchHttpTransport menambahkan Bearer header dan retry saat status 503', async () => {
  let attempts = 0;
  let capturedAuth = '';

  const transport = new FetchHttpTransport({
    tokenProvider: new DemoTokenProvider(),
    maxRetries: 2,
    baseDelayMs: 5,
    fetchImpl: (async (_url: string | URL | Request, init?: RequestInit) => {
      attempts += 1;
      const headers = init?.headers as Record<string, string>;
      capturedAuth = headers['Authorization'] ?? '';

      if (attempts === 1) {
        return new Response(JSON.stringify({ error: { message: 'Temporary unavailable' } }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as unknown as typeof fetch,
  });

  const res = await transport.request<{ ok: boolean }>({
    method: 'GET',
    url: 'https://www.googleapis.com/drive/v3/files',
    query: { pageSize: 5 },
  });

  assert.equal(attempts, 2);
  assert.equal(capturedAuth, 'Bearer demo-octo-access-token');
  assert.equal(res.data.ok, true);
});

test('FetchHttpTransport melempar OctoError terstruktur pada HTTP 404', async () => {
  const transport = new FetchHttpTransport({
    tokenProvider: new DemoTokenProvider(),
    maxRetries: 0,
    fetchImpl: (async () =>
      new Response(JSON.stringify({ error: { message: 'File not found' } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })) as unknown as typeof fetch,
  });

  await assert.rejects(
    () => transport.request({ method: 'GET', url: 'https://www.googleapis.com/drive/v3/files/unknown' }),
    (err: unknown) => {
      assert.ok(err instanceof OctoError);
      assert.equal(err.code, 'HTTP_ERROR');
      assert.equal(err.statusCode, 404);
      assert.match(err.message, /File not found/);
      return true;
    },
  );
});

test('encodeMimeMessage mengodekan header UTF-8 dan isi email ke base64url', () => {
  const raw = encodeMimeMessage({
    to: 'rekan@perusahaan.id',
    subject: 'Laporan Proyek — Minggu Ini',
    body: 'Halo,\nBerikut pembaruan progres.',
  });

  assert.ok(!raw.includes('+'));
  assert.ok(!raw.includes('/'));
  assert.ok(!raw.includes('='));

  const decoded = Buffer.from(raw, 'base64url').toString('utf8');
  assert.match(decoded, /^To: rekan@perusahaan\.id/m);
  assert.match(decoded, /Subject: =\?UTF-8\?B\?/m);
  assert.match(decoded, /Berikut pembaruan progres\./);
});

test('WorkspaceClient mode demo mendukung seluruh layanan Drive, Sheets, Gmail, Calendar, dan Digest', async () => {
  const client = createWorkspaceClient({
    loadEnv: false,
    config: { mode: 'demo' },
  });

  // Drive: list, mkdir, upload
  const initialDrive = await client.drive.listFiles({ pageSize: 10 });
  assert.ok(initialDrive.files.length >= 3);

  const folder = await client.drive.createFolder('Dokumen Proyek Octo');
  assert.equal(folder.name, 'Dokumen Proyek Octo');

  const uploaded = await client.drive.uploadTextFile({
    name: 'catatan.md',
    content: '# Halo Workspace',
    parentId: folder.id,
  });
  assert.equal(uploaded.name, 'catatan.md');

  // Sheets: read, append, create
  const values = await client.sheets.readRange('demo-sheet-001', 'Tasks!A1:D4');
  assert.equal(values.values[0]?.[0], 'ID');

  const appended = await client.sheets.appendRows('demo-sheet-001', 'Tasks!A1:D4', [
    ['OCT-4', 'Uji End-to-End', 'Sari', 'Selesai'],
  ]);
  assert.equal(appended.updates.updatedRows, 1);

  const updatedValues = await client.sheets.readRange('demo-sheet-001', 'Tasks!A1:D4');
  assert.equal(updatedValues.values.length, 5);

  const newSheet = await client.sheets.createSpreadsheet('Audit Log 2026', ['Summary']);
  assert.equal(newSheet.properties.title, 'Audit Log 2026');

  // Gmail: list & send
  const emails = await client.gmail.listMessagesWithDetails({ maxResults: 5 });
  assert.ok(emails.length >= 2);

  const sent = await client.gmail.sendEmail({
    to: 'pimpinan@workspace-demo.id',
    subject: 'Update Harian Octo',
    body: 'Semua sinkronisasi berjalan lancar.',
  });
  assert.ok(sent.id.startsWith('msg-sent-'));

  // Calendar: list & create
  const events = await client.calendar.listEvents({ maxResults: 5 });
  assert.ok(events.length >= 2);

  const createdEvent = await client.calendar.createEvent({
    summary: 'Review Arsitektur Octo',
    startIso: '2026-12-31T14:00:00+07:00',
    endIso: '2026-12-31T15:00:00+07:00',
    location: 'Google Meet',
  });
  assert.equal(createdEvent.summary, 'Review Arsitektur Octo');

  // Workflow Digest lintas layanan + catat ke Sheets
  const digest = await client.workflows.generateDailyDigest({
    logToSpreadsheetId: 'demo-sheet-001',
    logRange: 'Log!A:D',
  });
  assert.ok(digest.events.length > 0);
  assert.ok(digest.emails.length > 0);
  assert.ok(digest.files.length > 0);
  assert.equal(digest.loggedRowToSheet?.spreadsheetId, 'demo-sheet-001');
});
