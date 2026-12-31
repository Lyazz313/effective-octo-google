import type { TokenProvider } from '../auth/types.ts';
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export interface HttpRequest {
    method: HttpMethod;
    url: string;
    query?: Record<string, string | number | boolean | undefined>;
    headers?: Record<string, string>;
    body?: unknown;
    rawBody?: string;
}
export interface HttpResponse<T = unknown> {
    status: number;
    headers: Record<string, string>;
    data: T;
}
export interface HttpTransport {
    request<T = unknown>(req: HttpRequest): Promise<HttpResponse<T>>;
}
export interface FetchTransportOptions {
    tokenProvider: TokenProvider;
    timeoutMs?: number;
    maxRetries?: number;
    baseDelayMs?: number;
    fetchImpl?: typeof fetch;
}
export declare function appendQueryParams(rawUrl: string, query?: Record<string, string | number | boolean | undefined>): string;
/**
 * HTTP client berbasis native fetch dengan Bearer auth otomatis, timeout, dan exponential backoff retry.
 */
export declare class FetchHttpTransport implements HttpTransport {
    private readonly tokenProvider;
    private readonly timeoutMs;
    private readonly maxRetries;
    private readonly baseDelayMs;
    private readonly fetchImpl;
    constructor(options: FetchTransportOptions);
    request<T = unknown>(req: HttpRequest): Promise<HttpResponse<T>>;
}
//# sourceMappingURL=client.d.ts.map