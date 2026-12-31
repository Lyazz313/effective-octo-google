import { OctoError, isRetryableStatus } from "../errors.js";
export function appendQueryParams(rawUrl, query) {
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
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
function extractGoogleErrorMessage(payload, fallback) {
    if (typeof payload === 'object' && payload !== null) {
        const maybeErr = payload.error;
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
export class FetchHttpTransport {
    tokenProvider;
    timeoutMs;
    maxRetries;
    baseDelayMs;
    fetchImpl;
    constructor(options) {
        this.tokenProvider = options.tokenProvider;
        this.timeoutMs = options.timeoutMs ?? 15_000;
        this.maxRetries = options.maxRetries ?? 2;
        this.baseDelayMs = options.baseDelayMs ?? 300;
        this.fetchImpl = options.fetchImpl ?? fetch;
    }
    async request(req) {
        const targetUrl = appendQueryParams(req.url, req.query);
        const accessToken = await this.tokenProvider.getAccessToken();
        const headers = {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/json',
            ...req.headers,
        };
        let bodyPayload;
        if (req.rawBody !== undefined) {
            bodyPayload = req.rawBody;
        }
        else if (req.body !== undefined) {
            bodyPayload = JSON.stringify(req.body);
            if (!headers['Content-Type']) {
                headers['Content-Type'] = 'application/json; charset=utf-8';
            }
        }
        let attempt = 0;
        while (true) {
            attempt += 1;
            let response;
            try {
                response = await this.fetchImpl(targetUrl, {
                    method: req.method,
                    headers,
                    body: bodyPayload,
                    signal: AbortSignal.timeout(this.timeoutMs),
                });
            }
            catch (error) {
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
            let parsed = null;
            if (rawText.trim().length > 0) {
                try {
                    parsed = JSON.parse(rawText);
                }
                catch {
                    parsed = rawText;
                }
            }
            if (!response.ok) {
                if (isRetryableStatus(response.status) && attempt <= this.maxRetries) {
                    const retryAfter = Number(response.headers.get('retry-after'));
                    const delayMs = Number.isFinite(retryAfter) && retryAfter > 0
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
            const normalizedHeaders = {};
            response.headers.forEach((val, key) => {
                normalizedHeaders[key.toLowerCase()] = val;
            });
            return {
                status: response.status,
                headers: normalizedHeaders,
                data: parsed,
            };
        }
    }
}
//# sourceMappingURL=client.js.map