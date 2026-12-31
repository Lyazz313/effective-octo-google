import type { HttpTransport } from '../http/client.ts';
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
export declare class DriveService {
    private readonly http;
    constructor(http: HttpTransport);
    listFiles(options?: DriveListOptions): Promise<DriveListResult>;
    getFile(fileId: string, fields?: string): Promise<DriveFile>;
    createFolder(name: string, parentId?: string): Promise<DriveFile>;
    uploadTextFile(options: UploadTextFileOptions): Promise<DriveFile>;
    deleteFile(fileId: string): Promise<void>;
}
//# sourceMappingURL=drive.d.ts.map