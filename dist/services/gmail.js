import { OctoError } from "../errors.js";
const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';
export function extractHeader(headers, name) {
    if (!headers) {
        return '';
    }
    const target = name.toLowerCase();
    return headers.find((h) => h.name.toLowerCase() === target)?.value ?? '';
}
function encodeSubjectHeader(subject) {
    // Gunakan encoded-word RFC 2047 jika mengandung karakter non-ASCII
    if (/^[\x20-\x7E]*$/.test(subject)) {
        return subject;
    }
    return `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`;
}
/**
 * Membangun pesan MIME RFC 2822 dan mengodekannya ke format base64url untuk Gmail API.
 */
export function encodeMimeMessage(options) {
    const sanitizedTo = options.to.replace(/[\r\n]/g, '').trim();
    const sanitizedSubject = options.subject.replace(/[\r\n]/g, ' ').trim();
    if (!sanitizedTo) {
        throw new OctoError('Alamat tujuan email (to) wajib diisi.', { code: 'VALIDATION_ERROR' });
    }
    const headers = [
        `To: ${sanitizedTo}`,
        ...(options.cc ? [`Cc: ${options.cc.replace(/[\r\n]/g, '').trim()}`] : []),
        ...(options.bcc ? [`Bcc: ${options.bcc.replace(/[\r\n]/g, '').trim()}`] : []),
        `Subject: ${encodeSubjectHeader(sanitizedSubject)}`,
        'MIME-Version: 1.0',
        `Content-Type: ${options.isHtml ? 'text/html' : 'text/plain'}; charset="UTF-8"`,
        'Content-Transfer-Encoding: 8bit',
    ];
    const rawMessage = `${headers.join('\r\n')}\r\n\r\n${options.body}`;
    return Buffer.from(rawMessage, 'utf8').toString('base64url');
}
export function summarizeGmailMessage(msg) {
    const headers = msg.payload?.headers;
    return {
        id: msg.id,
        threadId: msg.threadId,
        from: extractHeader(headers, 'From'),
        to: extractHeader(headers, 'To'),
        subject: extractHeader(headers, 'Subject') || '(Tanpa Subjek)',
        date: extractHeader(headers, 'Date'),
        snippet: msg.snippet ?? '',
        labelIds: msg.labelIds ?? [],
    };
}
/**
 * Service client untuk Gmail API v1.
 */
export class GmailService {
    http;
    constructor(http) {
        this.http = http;
    }
    async listMessages(options = {}) {
        const res = await this.http.request({
            method: 'GET',
            url: `${GMAIL_API_BASE}/messages`,
            query: {
                q: options.query,
                maxResults: options.maxResults ?? 10,
                labelIds: options.labelIds?.join(','),
            },
        });
        return res.data.messages ?? [];
    }
    async getMessage(messageId, format = 'metadata') {
        if (!messageId.trim()) {
            throw new OctoError('messageId tidak boleh kosong.', { code: 'VALIDATION_ERROR' });
        }
        const res = await this.http.request({
            method: 'GET',
            url: `${GMAIL_API_BASE}/messages/${encodeURIComponent(messageId)}`,
            query: { format },
        });
        return res.data;
    }
    async listMessagesWithDetails(options = {}) {
        const refs = await this.listMessages(options);
        const messages = await Promise.all(refs.map((ref) => this.getMessage(ref.id, 'metadata')));
        return messages.map(summarizeGmailMessage);
    }
    async sendEmail(options) {
        const raw = encodeMimeMessage(options);
        const res = await this.http.request({
            method: 'POST',
            url: `${GMAIL_API_BASE}/messages/send`,
            body: { raw },
        });
        return res.data;
    }
}
//# sourceMappingURL=gmail.js.map