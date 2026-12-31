import { OctoError } from '../errors.ts';
import type { HttpTransport } from '../http/client.ts';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';
const DEFAULT_FILE_FIELDS = 'id, name, mimeType, modifiedTime, size, webViewLink, parents';

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  parents?: string[];
}

export interface DriveListOptions {
  query?: string;
  pageSize?: number;
  orderBy?: string;
  pageToken?: string;
  fields?: string;
}

export interface DriveListResult {
  files: DriveFile[];
  nextPageToken?: string;
}

export interface UploadTextFileOptions {
  name: string;
  content: string;
  mimeType?: string;
  parentId?: string;
}

/**
 * Service client untuk Google Drive API v3.
 */
export class DriveService {
  private readonly http: HttpTransport;

  constructor(http: HttpTransport) {
    this.http = http;
  }

  async listFiles(options: DriveListOptions = {}): Promise<DriveListResult> {
    const res = await this.http.request<DriveListResult>({
      method: 'GET',
      url: `${DRIVE_API_BASE}/files`,
      query: {
        q: options.query,
        pageSize: options.pageSize ?? 20,
        orderBy: options.orderBy ?? 'modifiedTime desc',
        pageToken: options.pageToken,
        fields: options.fields ?? `nextPageToken, files(${DEFAULT_FILE_FIELDS})`,
      },
    });
    return {
      files: res.data.files ?? [],
      nextPageToken: res.data.nextPageToken,
    };
  }

  async getFile(fileId: string, fields = DEFAULT_FILE_FIELDS): Promise<DriveFile> {
    if (!fileId.trim()) {
      throw new OctoError('fileId tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
    }

    const res = await this.http.request<DriveFile>({
      method: 'GET',
      url: `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`,
      query: { fields },
    });
    return res.data;
  }

  async createFolder(name: string, parentId?: string): Promise<DriveFile> {
    if (!name.trim()) {
      throw new OctoError('Nama folder tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
    }

    const body: Record<string, unknown> = {
      name: name.trim(),
      mimeType: FOLDER_MIME_TYPE,
    };
    if (parentId) {
      body['parents'] = [parentId];
    }

    const res = await this.http.request<DriveFile>({
      method: 'POST',
      url: `${DRIVE_API_BASE}/files`,
      query: { fields: DEFAULT_FILE_FIELDS },
      body,
    });
    return res.data;
  }

  async uploadTextFile(options: UploadTextFileOptions): Promise<DriveFile> {
    if (!options.name.trim()) {
      throw new OctoError('Nama file tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
    }

    const mimeType = options.mimeType ?? 'text/plain; charset=utf-8';
    const metadata: Record<string, unknown> = {
      name: options.name.trim(),
      mimeType: mimeType.split(';')[0]?.trim() ?? 'text/plain',
    };
    if (options.parentId) {
      metadata['parents'] = [options.parentId];
    }

    const boundary = `octo_boundary_${Date.now().toString(36)}`;
    const multipartBody = [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(metadata),
      `--${boundary}`,
      `Content-Type: ${mimeType}`,
      '',
      options.content,
      `--${boundary}--`,
      '',
    ].join('\r\n');

    const res = await this.http.request<DriveFile>({
      method: 'POST',
      url: `${DRIVE_UPLOAD_BASE}/files`,
      query: {
        uploadType: 'multipart',
        fields: DEFAULT_FILE_FIELDS,
      },
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      rawBody: multipartBody,
    });
    return res.data;
  }

  async deleteFile(fileId: string): Promise<void> {
    if (!fileId.trim()) {
      throw new OctoError('fileId tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
    }

    await this.http.request<void>({
      method: 'DELETE',
      url: `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`,
    });
  }
}
