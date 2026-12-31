import { OctoError } from "../errors.js";
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';
const DEFAULT_FILE_FIELDS = 'id, name, mimeType, modifiedTime, size, webViewLink, parents';
/**
 * Service client untuk Google Drive API v3.
 */
export class DriveService {
    http;
    constructor(http) {
        this.http = http;
    }
    async listFiles(options = {}) {
        const res = await this.http.request({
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
    async getFile(fileId, fields = DEFAULT_FILE_FIELDS) {
        if (!fileId.trim()) {
            throw new OctoError('fileId tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
        }
        const res = await this.http.request({
            method: 'GET',
            url: `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`,
            query: { fields },
        });
        return res.data;
    }
    async createFolder(name, parentId) {
        if (!name.trim()) {
            throw new OctoError('Nama folder tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
        }
        const body = {
            name: name.trim(),
            mimeType: FOLDER_MIME_TYPE,
        };
        if (parentId) {
            body['parents'] = [parentId];
        }
        const res = await this.http.request({
            method: 'POST',
            url: `${DRIVE_API_BASE}/files`,
            query: { fields: DEFAULT_FILE_FIELDS },
            body,
        });
        return res.data;
    }
    async uploadTextFile(options) {
        if (!options.name.trim()) {
            throw new OctoError('Nama file tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
        }
        const mimeType = options.mimeType ?? 'text/plain; charset=utf-8';
        const metadata = {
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
        const res = await this.http.request({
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
    async deleteFile(fileId) {
        if (!fileId.trim()) {
            throw new OctoError('fileId tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
        }
        await this.http.request({
            method: 'DELETE',
            url: `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`,
        });
    }
}
//# sourceMappingURL=drive.js.map