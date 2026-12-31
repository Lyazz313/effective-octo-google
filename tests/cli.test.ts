import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runCli } from '../src/cli.ts';
import { createWorkspaceClient } from '../src/index.ts';

function createMemoryIo() {
  const out: string[] = [];
  const err: string[] = [];
  return {
    out,
    err,
    io: {
      stdout: (line: string) => out.push(line),
      stderr: (line: string) => err.push(line),
    },
  };
}

test('CLI menampilkan bantuan dan versi dengan exit code 0', async () => {
  const helpRun = createMemoryIo();
  assert.equal(await runCli(['--help'], helpRun.io), 0);
  assert.match(helpRun.out.join('\n'), /effective-google-octo/);

  const versionRun = createMemoryIo();
  assert.equal(await runCli(['--version'], versionRun.io), 0);
  assert.equal(versionRun.out[0], '1.0.0');
});

test('CLI doctor, drive, sheets, gmail, calendar, dan digest berjalan pada mode --demo', async () => {
  const client = createWorkspaceClient({ loadEnv: false, config: { mode: 'demo' } });

  const doctor = createMemoryIo();
  assert.equal(await runCli(['doctor', '--demo', '--json'], doctor.io, client), 0);
  const doctorJson = JSON.parse(doctor.out.join('\n')) as { mode: string; auth: { authenticated: boolean } };
  assert.equal(doctorJson.mode, 'demo');
  assert.equal(doctorJson.auth.authenticated, true);

  const driveList = createMemoryIo();
  assert.equal(await runCli(['drive', 'list', '--demo', '--json'], driveList.io, client), 0);
  const filesJson = JSON.parse(driveList.out.join('\n')) as { files: unknown[] };
  assert.ok(filesJson.files.length >= 3);

  const sheetsRead = createMemoryIo();
  assert.equal(await runCli(['sheets', 'read', 'demo-sheet-001', 'Tasks!A1:D4', '--demo'], sheetsRead.io, client), 0);
  assert.match(sheetsRead.out.join('\n'), /Setup OAuth2 PKCE/);

  const gmailSend = createMemoryIo();
  assert.equal(
    await runCli(
      ['gmail', 'send', '--to', 'user@example.com', '--subject', 'Uji CLI', '--body', 'Halo', '--demo', '--json'],
      gmailSend.io,
      client,
    ),
    0,
  );
  const sentJson = JSON.parse(gmailSend.out.join('\n')) as { id: string };
  assert.ok(sentJson.id);

  const calCreate = createMemoryIo();
  assert.equal(
    await runCli(
      [
        'calendar',
        'create',
        '--summary',
        'Sync Mingguan',
        '--start',
        '2026-12-31T09:00:00+07:00',
        '--end',
        '2026-12-31T09:30:00+07:00',
        '--demo',
      ],
      calCreate.io,
      client,
    ),
    0,
  );
  assert.match(calCreate.out.join('\n'), /Agenda dibuat: Sync Mingguan/);

  const digest = createMemoryIo();
  assert.equal(
    await runCli(['digest', '--demo', '--sheet', 'demo-sheet-001', '--range', 'Log!A:D'], digest.io, client),
    0,
  );
  assert.match(digest.out.join('\n'), /Octo Workspace Digest \(DEMO\)/);
  assert.match(digest.out.join('\n'), /Snapshot dicatat ke demo-sheet-001/);
});

test('CLI mengembalikan exit code 1 untuk perintah tidak dikenal atau auth belum dikonfigurasi', async () => {
  const unknownCmd = createMemoryIo();
  assert.equal(await runCli(['perintah-ngawur', '--demo'], unknownCmd.io), 1);
  assert.match(unknownCmd.err.join('\n'), /VALIDATION_ERROR/);

  const liveClient = createWorkspaceClient({
    loadEnv: false,
    config: {
      mode: 'live',
      clientId: undefined,
      accessToken: undefined,
      serviceAccountKeyPath: undefined,
    },
  });
  const unconfigured = createMemoryIo();
  assert.equal(await runCli(['drive', 'list'], unconfigured.io, liveClient), 1);
  assert.match(unconfigured.err.join('\n'), /AUTH_REQUIRED/);
});
