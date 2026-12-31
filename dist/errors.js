/**
 * Representasi error terstruktur untuk seluruh SDK dan CLI effective-google-octo.
 */
export class OctoError extends Error {
    code;
    statusCode;
    endpoint;
    hint;
    details;
    constructor(message, options) {
        super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
        this.name = 'OctoError';
        this.code = options.code;
        this.statusCode = options.statusCode;
        this.endpoint = options.endpoint;
        this.hint = options.hint;
        this.details = options.details;
    }
}
/**
 * Menentukan apakah status HTTP aman untuk di-retry secara otomatis.
 */
export function isRetryableStatus(status) {
    return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}
//# sourceMappingURL=errors.js.map