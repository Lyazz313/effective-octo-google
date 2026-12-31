import type { TokenProvider } from '../auth/types.ts';
import { OctoError, isRetryableStatus } from '../errors.ts';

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

export function appendQueryParams(
  rawUrl: string,
  query?: Record<string, string | number | boolean | undefined>,
): string {
  if (!query) {
    return rawUrl;
  }

  const url = new URL(rawUrl);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractGoogleErrorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === 'object' && payload !== null) {
    const maybeErr = (payload as { error?: { message?: string } | string }).error;
    if (typeof maybeErr === 'string') {
      return maybeErr;
    }
    if (typeof maybeErr === 'object' && maybeErr !== null && typeof maybeErr.message === 'string') {
      return maybeErr.message;
    }
  }
  return fallback;
}

/**
 * HTTP client berbasis native fetch dengan Bearer auth otomatis, timeout, dan exponential backoff retry.
 */
export class FetchHttpTransport implements HttpTransport {
  private readonly tokenProvider: TokenProvider;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly baseDelayMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: FetchTransportOptions) {
    this.tokenProvider = options.tokenProvider;
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.maxRetries = options.maxRetries ?? 2;
    this.baseDelayMs = options.baseDelayMs ?? 300;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async request<T = unknown>(req: HttpRequest): Promise<HttpResponse<T>> {
    const targetUrl = appendQueryParams(req.url, req.query);
    const accessToken = await this.tokenProvider.getAccessToken();

    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
      ...req.headers,
    };

    let bodyPayload: string | undefined;
    if (req.rawBody !== undefined) {
      bodyPayload = req.rawBody;
    } else if (req.body !== undefined) {
      bodyPayload = JSON.stringify(req.body);
      if (!headers['Content-Type']) {
        headers['Content-Type'] = 'application/json; charset=utf-8';
      }
    }

    let attempt = 0;
    while (true) {
      attempt += 1;
      let response: Response;
      try {
        response = await this.fetchImpl(targetUrl, {
          method: req.method,
          headers,
          body: bodyPayload,
          signal: AbortSignal.timeout(this.timeoutMs),
        });
      } catch (error) {
        if (attempt <= this.maxRetries) {
          await sleep(this.baseDelayMs * attempt);
          continue;
        }
        throw new OctoError(`Koneksi ke Google API gagal pada ${req.method} ${targetUrl}`, {
          code: 'NETWORK_ERROR',
          endpoint: targetUrl,
          cause: error,
        });
      }

      const rawText = await response.text();
      let parsed: unknown = null;
      if (rawText.trim().length > 0) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          parsed = rawText;
        }
      }

      if (!response.ok) {
        if (isRetryableStatus(response.status) && attempt <= this.maxRetries) {
          const retryAfter = Number(response.headers.get('retry-after'));
          const delayMs =
            Number.isFinite(retryAfter) && retryAfter > 0
              ? retryAfter * 1000
              : this.baseDelayMs * 2 ** (attempt - 1);
          await sleep(delayMs);
          continue;
        }

        const msg = extractGoogleErrorMessage(parsed, response.statusText || 'HTTP Error');
        throw new OctoError(`Google API error (${response.status}): ${msg}`, {
          code: 'HTTP_ERROR',
          statusCode: response.status,
          endpoint: targetUrl,
          details: parsed,
        });
      }

      const normalizedHeaders: Record<string, string> = {};
      response.headers.forEach((val, key) => {
        normalizedHeaders[key.toLowerCase()] = val;
      });

      return {
        status: response.status,
        headers: normalizedHeaders,
        data: parsed as T,
      };
    }
  }
}
