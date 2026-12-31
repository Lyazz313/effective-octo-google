import { createWorkspaceClient } from '../src/index.ts';

/**
 * Contoh penggunaan programmatic SDK effective-google-octo dalam mode demo.
 * Jalankan dengan: node examples/workspace-sync.ts
 */
async function main(): Promise<void> {
  const octo = createWorkspaceClient({
    config: { mode: 'demo' },
  });

  // 1. Cek daftar file di Google Drive
  const driveFiles = await octo.drive.listFiles({ pageSize: 5 });
  console.log(`Drive (${driveFiles.files.length} file):`);
  for (const file of driveFiles.files) {
    console.log(`- ${file.name} [${file.id}]`);
  }

  // 2. Baca data dari Google Sheets
  const sheet = await octo.sheets.readRange('demo-sheet-001', 'Tasks!A1:D4');
  console.log('\nGoogle Sheets (Tasks!A1:D4):');
  console.table(sheet.values);

  // 3. Buat ringkasan lintas layanan (Calendar + Gmail + Drive -> catat ke Sheets)
  const digest = await octo.workflows.generateDailyDigest({
    logToSpreadsheetId: 'demo-sheet-001',
    logRange: 'Log!A:D',
  });

  console.log('\nRingkasan Digest:', {
    agenda: digest.events.length,
    email: digest.emails.length,
    fileDrive: digest.files.length,
    sheetLog: digest.loggedRowToSheet,
  });
}

void main();
