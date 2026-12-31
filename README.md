# effective-google-octo

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**SDK modular dan CLI berbasis Node.js & TypeScript untuk integrasi terpadu Google Workspace (Drive, Sheets, Gmail, dan Calendar) tanpa dependensi runtime eksternal.**

---

## Pratinjau CLI

![Tampilan CLI effective-google-octo](docs/images/cli-help.png)

---

## Deskripsi Project

**`effective-google-octo`** adalah toolkit otomasi dan integrasi Google Workspace yang dirancang agar ringan, modular, aman secara tipe (*type-safe*), dan langsung siap pakai. Terinspirasi dari filosofi *octo* (banyak lengan yang bekerja selaras dari satu pusat kendali), project ini menyatukan empat layanan inti Google Workspace—**Google Drive**, **Google Sheets**, **Gmail**, dan **Google Calendar**—dalam satu antarmuka TypeScript yang konsisten.

Project ini mengatasi masalah klasik saat membangun integrasi Google Workspace di Node.js, seperti ukuran paket SDK yang besar, konfigurasi autentikasi yang berulang, serta sulitnya menguji alur kerja tanpa akun Google Cloud aktif:

- **Nol Dependensi Runtime (*Zero Runtime Dependencies*)**: Memanfaatkan API bawaan Node.js modern (`fetch`, `node:crypto`, `node:http`, `node:test`, `node:util`), sehingga instalasi cepat dan jejak dependensi sangat minimal.
- **Dukungan Autentikasi Lengkap**: Mendukung **OAuth 2.0 (Authorization Code + PKCE & auto-refresh)** untuk pengguna interaktif, **Service Account (JWT RS256 + Domain-Wide Delegation)** untuk automasi server/cron, serta **Static Access Token** untuk pengujian cepat.
- **Mode Demo Lokal (`--demo`)**: Dilengkapi simulator *in-memory* (`MockWorkspaceTransport`) untuk Drive, Sheets, Gmail, dan Calendar sehingga seluruh perintah CLI maupun SDK dapat dijalankan dan diuji secara lokal tanpa kredensial Google Cloud.
- **HTTP Transport Tangguh**: Dilengkapi timeout otomatis, injeksi header Bearer token, serta mekanisme *retry* dengan *exponential backoff* untuk status sementara (`408`, `429`, `5xx`).
- **Orkestrasi Lintas Layanan (`Octo Digest`)**: Menyediakan alur kerja siap pakai yang menarik agenda Calendar, email terbaru Gmail, dan file Drive secara paralel, lalu mencatat ringkasannya ke Google Sheets.

### Deskripsi Singkat untuk Repositori GitHub

> **Short Description (Repository About):**
> `SDK modular dan CLI berbasis Node.js & TypeScript untuk integrasi terpadu Google Workspace (Drive, Sheets, Gmail, Calendar) dengan OAuth2 PKCE, Service Account JWT, dan mode demo lokal tanpa dependensi runtime.`

---

## Fitur Utama

| Layanan / Modul | Kemampuan yang Tersedia |
| --- | --- |
| **Google Drive (`v3`)** | Daftar & pencarian file (`query`), detail metadata file, buat folder, unggah file teks (*multipart upload*), dan hapus file. |
| **Google Sheets (`v4`)** | Ambil metadata spreadsheet, baca rentang sel (*range*), perbarui sel, tambah baris baru (`append`), dan buat spreadsheet baru. |
| **Gmail (`v1`)** | Daftar pesan & pencarian query Gmail, ambil detail pesan beserta header (`From`, `To`, `Subject`, `Date`), serta kirim email teks/HTML dengan encoding MIME RFC 2822 & subjek UTF-8. |
| **Google Calendar (`v3`)** | Daftar kalender pengguna, daftar agenda mendatang, buat agenda baru lengkap dengan zona waktu & daftar peserta, serta hapus agenda. |
| **Orkestrasi (`digest`)** | Menggabungkan Calendar, Gmail, dan Drive secara paralel serta mencatat log jumlah aktivitas ke Google Sheets. |
| **Autentikasi (`auth`)** | OAuth 2.0 + PKCE (`S256`) dengan callback server lokal, penyimpanan token aman (`.octo-tokens.json`), dan penandatanganan JWT RS256 untuk Service Account. |
| **CLI (`octo`)** | Antarmuka baris perintah lengkap dengan dukungan `--demo` dan output `--json` untuk kebutuhan scripting. |

---

## Struktur Direktori

```text
effective-google-octo/
├── src/
│   ├── auth/
│   │   ├── index.ts            # Pemilih strategi autentikasi otomatis
│   │   ├── oauth2.ts           # OAuth 2.0 PKCE, callback server, & auto-refresh
│   │   ├── service-account.ts  # Penandatanganan JWT RS256 untuk Service Account
│   │   ├── token-store.ts      # Penyimpanan token OAuth2 lokal
│   │   └── types.ts            # Definisi tipe autentikasi
│   ├── demo/
│   │   └── mock-transport.ts   # Simulator in-memory Google Workspace (--demo)
│   ├── http/
│   │   └── client.ts           # Fetch HTTP transport + retry & error parsing
│   ├── services/
│   │   ├── calendar.ts         # Client Google Calendar API v3
│   │   ├── drive.ts            # Client Google Drive API v3
│   │   ├── gmail.ts            # Client Gmail API v1 & MIME encoder
│   │   └── sheets.ts           # Client Google Sheets API v4
│   ├── workflows/
│   │   └── digest.ts           # Orkestrasi lintas layanan (Octo Digest)
│   ├── cli.ts                  # Entrypoint CLI `octo`
│   ├── client.ts               # Factory `createWorkspaceClient()`
│   ├── config.ts               # Loader `.env` dan konfigurasi Workspace
│   ├── errors.ts               # Kelas error terstruktur `OctoError`
│   └── index.ts                # Public exports SDK
├── docs/
│   └── images/
│       └── cli-help.png        # Screenshot tampilan CLI effective-google-octo
├── examples/
│   └── workspace-sync.ts       # Contoh penggunaan SDK secara programmatic
├── tests/
│   ├── auth-and-config.test.ts # Unit test config, OAuth2, dan JWT Service Account
│   ├── http-and-services.test.ts # Unit test HTTP retry, MIME, layanan, & digest
│   └── cli.test.ts             # Pengujian perintah CLI end-to-end (mode demo)
├── .env.example                # Template variabel environment
├── .gitignore
├── LICENSE
├── package.json
├── tsconfig.json
├── tsconfig.build.json
└── README.md
```

---

## Prasyarat & Instalasi

### Prasyarat

- **Node.js `>= 22.0.0`** (direkomendasikan Node.js v22 LTS atau v24+, sudah mendukung native `fetch`, `node:test`, dan eksekusi TypeScript modern).
- **npm** (atau package manager Node.js lainnya).

### Langkah Instalasi

```bash
# 1. Clone atau masuk ke direktori project
cd effective-google-octo

# 2. Pasang devDependencies (TypeScript & @types/node)
npm install

# 3. Verifikasi typecheck dan kompilasi ke folder dist/
npm run typecheck
npm run build
```

---

## Konfigurasi & Autentikasi

Project dapat langsung dicoba menggunakan **Mode Demo** tanpa konfigurasi apa pun. Untuk terhubung ke akun Google Workspace asli (*Live Mode*), salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Lalu pilih salah satu metode autentikasi berikut:

### 1. OAuth 2.0 (Interaktif / Akun Personal atau Workspace)

1. Buka [Google Cloud Console](https://console.cloud.google.com/), buat project baru atau pilih project yang ada.
2. Aktifkan API yang dibutuhkan: **Google Drive API**, **Google Sheets API**, **Gmail API**, dan **Google Calendar API**.
3. Pada menu **APIs & Services → Credentials**, buat **OAuth 2.0 Client ID** (tipe *Desktop App* atau *Web Application* dengan Authorized Redirect URI: `http://127.0.0.1:8787/oauth2callback`).
4. Isi variabel di `.env`:
   ```env
   OCTO_MODE=live
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   GOOGLE_REDIRECT_URI=http://127.0.0.1:8787/oauth2callback
   ```
5. Jalankan login interaktif melalui CLI:
   ```bash
   npm run cli -- auth login
   ```
   Token akan tersimpan otomatis di `.octo-tokens.json` dan diperbarui secara otomatis saat kedaluwarsa.

### 2. Service Account (Automasi Server / CI / Cron)

1. Buat **Service Account** di Google Cloud Console dan unduh file kunci JSON-nya.
2. Isi path file JSON di `.env`:
   ```env
   OCTO_MODE=live
   GOOGLE_SERVICE_ACCOUNT_KEY_PATH=./credentials/service-account.json
   # Opsional jika menggunakan Domain-Wide Delegation di Google Workspace:
   GOOGLE_IMPERSONATE_EMAIL=user@domain-anda.com
   ```
3. Pastikan file/folder Drive atau Google Sheet telah dibagikan (*Share*) ke alamat email Service Account (jika tidak memakai *Domain-Wide Delegation*).

### 3. Static Access Token (Pengujian Cepat)

```env
OCTO_MODE=live
GOOGLE_ACCESS_TOKEN=ya29.a0AfH6SM...
```

> **Catatan Keamanan:** File `.env`, `.octo-tokens.json`, dan folder `credentials/` sudah dimasukkan ke dalam `.gitignore` agar rahasia tidak ikut terunggah ke repositori Git.

---

## Panduan Penggunaan CLI (`octo`)

Anda dapat menjalankan CLI melalui `npm run dev -- <perintah>` (langsung dari TypeScript), `npm run cli -- <perintah>` (hasil build `dist/`), atau setelah `npm link` cukup memanggil `octo <perintah>`.

Tambahkan `--demo` untuk mencoba semua perintah tanpa kredensial Google Cloud, dan `--json` untuk output terstruktur.

### Memeriksa Status & Kesehatan

```bash
# Cek kesiapan environment & autentikasi (mode demo)
npm run dev -- doctor --demo

# Cek status autentikasi live
npm run dev -- auth status
```

### Google Drive

```bash
# Lihat daftar file terbaru
npm run dev -- drive list --demo

# Cari file berdasarkan nama
npm run dev -- drive list --query "name contains 'Roadmap'" --demo

# Buat folder baru
npm run dev -- drive mkdir "Folder Proyek Baru" --demo

# Unggah file teks
npm run dev -- drive upload "catatan.md" --content "# Ringkasan Rapat" --mime "text/markdown" --demo
```

### Google Sheets

```bash
# Baca rentang sel pada spreadsheet demo
npm run dev -- sheets read demo-sheet-001 "Tasks!A1:D4" --demo

# Tambahkan baris baru
npm run dev -- sheets append demo-sheet-001 "Tasks!A1:D4" --values '[["OCT-4","Integrasi Calendar","Andi","Selesai"]]' --demo

# Buat spreadsheet baru
npm run dev -- sheets create "Laporan Bulanan" --sheets "Ringkasan,Log" --demo
```

### Gmail

```bash
# Lihat daftar email terbaru
npm run dev -- gmail list --demo

# Baca detail pesan berdasarkan ID
npm run dev -- gmail read msg-demo-001 --demo

# Kirim email
npm run dev -- gmail send --to "rekan@contoh.id" --subject "Update Proyek" --body "Sinkronisasi selesai." --demo
```

### Google Calendar

```bash
# Lihat agenda mendatang
npm run dev -- calendar list --demo

# Buat agenda baru
npm run dev -- calendar create --summary "Sprint Planning" --start "2026-12-31T10:00:00+07:00" --end "2026-12-31T11:30:00+07:00" --location "Google Meet" --demo
```

### Orkestrasi Lintas Layanan (`digest`)

```bash
# Jalankan ringkasan gabungan (Calendar + Gmail + Drive)
npm run dev -- digest --demo

# Jalankan ringkasan sekaligus catat snapshot ke Google Sheets
npm run dev -- digest --demo --sheet demo-sheet-001 --range "Log!A:D" --json
```

---

## Panduan Penggunaan sebagai SDK (TypeScript / Node.js)

Impor `createWorkspaceClient` untuk mengintegrasikan seluruh layanan Workspace ke dalam aplikasi backend, worker, atau skrip automasi Anda:

```ts
import { createWorkspaceClient, OctoError } from 'effective-google-octo';

async function run() {
  // Gunakan mode: 'live' untuk produksi (otomatis membaca .env)
  // atau mode: 'demo' untuk simulasi lokal.
  const octo = createWorkspaceClient({
    config: { mode: 'demo' },
  });

  try {
    // 1. Ambil file Drive & agenda Calendar secara paralel
    const [files, events] = await Promise.all([
      octo.drive.listFiles({ pageSize: 5 }),
      octo.calendar.listEvents({ maxResults: 5 }),
    ]);

    console.log('Jumlah file Drive:', files.files.length);
    console.log('Jumlah agenda Calendar:', events.length);

    // 2. Tambah baris log ke Google Sheets
    await octo.sheets.appendRows('demo-sheet-001', 'Log!A:D', [
      [new Date().toISOString(), events.length, 0, files.files.length],
    ]);

    // 3. Jalankan workflow digest gabungan
    const digest = await octo.workflows.generateDailyDigest();
    console.log('Email terbaru:', digest.emails.map((e) => e.subject));
  } catch (error) {
    if (error instanceof OctoError) {
      console.error(`[${error.code}] ${error.message}`);
      if (error.hint) {
        console.error('Saran:', error.hint);
      }
    } else {
      throw error;
    }
  }
}

void run();
```

Contoh lengkap dapat dijalankan langsung melalui:

```bash
node examples/workspace-sync.ts
```

---

## Pengujian & Pengembangan

Seluruh pengujian menggunakan `node:test` bawaan Node.js dan tidak memerlukan koneksi internet:

```bash
# Jalankan seluruh unit & integration test
npm test

# Validasi tipe TypeScript (tanpa emit)
npm run typecheck

# Kompilasi TypeScript ke folder dist/
npm run build

# Jalankan demo digest dari hasil build
npm run demo
```

---

## Lisensi

Project ini dilisensikan di bawah **MIT License** — lihat berkas [LICENSE](./LICENSE) untuk teks lisensi lengkap.

```text
MIT License — bebas digunakan, dimodifikasi, didistribusikan, maupun dipakai untuk kebutuhan pribadi dan komersial dengan tetap menyertakan pemberitahuan hak cipta dan izin lisensi.
```
