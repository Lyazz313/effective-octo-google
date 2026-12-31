export type OctoErrorCode =
  | 'CONFIG_ERROR'
  | 'AUTH_REQUIRED'
  | 'AUTH_FAILED'
  | 'HTTP_ERROR'
  | 'NETWORK_ERROR'
  | 'VALIDATION_ERROR';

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
export class OctoError extends Error {
  readonly code: OctoErrorCode;
  readonly statusCode: number | undefined;
  readonly endpoint: string | undefined;
  readonly hint: string | undefined;
  readonly details: unknown;

  constructor(message: string, options: OctoErrorOptions) {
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
export function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}
