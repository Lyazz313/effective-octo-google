import type { HttpTransport } from '../http/client.ts';
export interface GmailMessageHeader {
    name: string;
    value: string;
}
export interface GmailMessageRef {
    id: string;
    threadId: string;
}
export interface GmailMessage {
    id: string;
    threadId: string;
    labelIds?: string[];
    snippet?: string;
    internalDate?: string;
    payload?: {
        mimeType?: string;
        headers?: GmailMessageHeader[];
        body?: {
            data?: string;
            size?: number;
        };
        parts?: Array<{
            mimeType?: string;
            body?: {
                data?: string;
            };
        }>;
    };
}
export interface GmailSummary {
    id: string;
    threadId: string;
    from: string;
    to: string;
    subject: string;
    date: string;
    snippet: string;
    labelIds: string[];
}
export interface SendEmailOptions {
    to: string;
    subject: string;
    body: string;
    cc?: string;
    bcc?: string;
    isHtml?: boolean;
}
export interface GmailListOptions {
    query?: string;
    maxResults?: number;
    labelIds?: string[];
}
export declare function extractHeader(headers: GmailMessageHeader[] | undefined, name: string): string;
/**
 * Membangun pesan MIME RFC 2822 dan mengodekannya ke format base64url untuk Gmail API.
 */
export declare function encodeMimeMessage(options: SendEmailOptions): string;
export declare function summarizeGmailMessage(msg: GmailMessage): GmailSummary;
/**
 * Service client untuk Gmail API v1.
 */
export declare class GmailService {
    private readonly http;
    constructor(http: HttpTransport);
    listMessages(options?: GmailListOptions): Promise<GmailMessageRef[]>;
    getMessage(messageId: string, format?: 'minimal' | 'full' | 'metadata'): Promise<GmailMessage>;
    listMessagesWithDetails(options?: GmailListOptions): Promise<GmailSummary[]>;
    sendEmail(options: SendEmailOptions): Promise<GmailMessageRef>;
}
//# sourceMappingURL=gmail.d.ts.map