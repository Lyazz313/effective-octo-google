export type OctoErrorCode = 'CONFIG_ERROR' | 'AUTH_REQUIRED' | 'AUTH_FAILED' | 'HTTP_ERROR' | 'NETWORK_ERROR' | 'VALIDATION_ERROR';
export interface OctoErrorOptions {
    code: OctoErrorCode;
    statusCode?: number;
    endpoint?: string;
    hint?: string;
    details?: unknown;
    cause?: unknown;
}
/**
 * Representasi error terstruktur untuk seluruh SDK dan CLI effective-google-octo.
 */
export declare class OctoError extends Error {
    readonly code: OctoErrorCode;
    readonly statusCode: number | undefined;
    readonly endpoint: string | undefined;
    readonly hint: string | undefined;
    readonly details: unknown;
    constructor(message: string, options: OctoErrorOptions);
}
/**
 * Menentukan apakah status HTTP aman untuk di-retry secara otomatis.
 */
export declare function isRetryableStatus(status: number): boolean;
//# sourceMappingURL=errors.d.ts.map