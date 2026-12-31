import { createSign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { OctoError } from '../errors.ts';
import type { AuthStatus, TokenProvider } from './types.ts';

const DEFAULT_TOKEN_URI = 'https://oauth2.googleapis.com/token';

export interface ServiceAccountCredentials {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

export interface ServiceAccountOptions {
  keyPath: string;
  scopes: string[];
  impersonateEmail?: string;
  fetchImpl?: typeof fetch;
}

function base64UrlEncodeJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

/**
 * Membuat signed JWT assertion (RS256) untuk alur Service Account Google.
 */
export function createServiceAccountJwt(params: {
  clientEmail: string;
  privateKey: string;
  scopes: string[];
  tokenUri?: string;
  impersonateEmail?: string;
  nowSeconds?: number;
}): string {
  const now = params.nowSeconds ?? Math.floor(Date.now() / 1000);
  const header = {
    alg: 'RS256',
    typ: 'JWT',
  };

  const payload: Record<string, unknown> = {
    iss: params.clientEmail,
    scope: params.scopes.join(' '),
    aud: params.tokenUri ?? DEFAULT_TOKEN_URI,
    iat: now,
    exp: now + 3600,
  };

  if (params.impersonateEmail) {
    payload['sub'] = params.impersonateEmail;
  }

  const unsignedToken = `${base64UrlEncodeJson(header)}.${base64UrlEncodeJson(payload)}`;
  const signer = createSign('RSA-SHA256');
  signer.update(unsignedToken);
  signer.end();
  const signature = signer.sign(params.privateKey).toString('base64url');

  return `${unsignedToken}.${signature}`;
}

/**
 * Provider autentikasi Google Service Account berbasis JWT RS256 (tanpa dependensi eksternal).
 */
export class ServiceAccountTokenProvider implements TokenProvider {
  readonly strategy = 'service-account' as const;
  private readonly keyPath: string;
  private readonly scopes: string[];
  private readonly impersonateEmail: string | undefined;
  private readonly fetchImpl: typeof fetch;
  private cachedToken: { accessToken: string; expiresAt: number } | null = null;
  private cachedCreds: ServiceAccountCredentials | null = null;

  constructor(options: ServiceAccountOptions) {
    this.keyPath = resolve(process.cwd(), options.keyPath);
    this.scopes = options.scopes;
    this.impersonateEmail = options.impersonateEmail;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async getAccessToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now() + 60_000) {
      return this.cachedToken.accessToken;
    }

    const creds = await this.loadCredentials();
    const tokenUri = creds.token_uri ?? DEFAULT_TOKEN_URI;
    const assertion = createServiceAccountJwt({
      clientEmail: creds.client_email,
      privateKey: creds.private_key,
      scopes: this.scopes,
      tokenUri,
      impersonateEmail: this.impersonateEmail,
    });

    const body = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    });

    const response = await this.fetchImpl(tokenUri, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const data = (await response.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: string;
      error_description?: string;
    };

    if (!response.ok || !data.access_token) {
      throw new OctoError(
        `Autentikasi Service Account gagal: ${data.error_description ?? data.error ?? response.statusText}`,
        {
          code: 'AUTH_FAILED',
          statusCode: response.status,
          endpoint: tokenUri,
          details: data,
        },
      );
    }

    this.cachedToken = {
      accessToken: data.access_token,
      expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    };

    return this.cachedToken.accessToken;
  }

  async getStatus(): Promise<AuthStatus> {
    try {
      const creds = await this.loadCredentials();
      return {
        authenticated: true,
        strategy: 'service-account',
        details: `Service Account siap (${creds.client_email})`,
        expiresAt: this.cachedToken?.expiresAt,
      };
    } catch (error) {
      return {
        authenticated: false,
        strategy: 'service-account',
        details: error instanceof Error ? error.message : 'File Service Account tidak valid',
      };
    }
  }

  private async loadCredentials(): Promise<ServiceAccountCredentials> {
    if (this.cachedCreds) {
      return this.cachedCreds;
    }

    let raw: string;
    try {
      raw = await readFile(this.keyPath, 'utf8');
    } catch (error) {
      throw new OctoError(`File Service Account tidak ditemukan di ${this.keyPath}`, {
        code: 'CONFIG_ERROR',
        cause: error,
        hint: 'Periksa kembali GOOGLE_SERVICE_ACCOUNT_KEY_PATH di file .env.',
      });
    }

    const parsed = JSON.parse(raw) as Partial<ServiceAccountCredentials>;
    if (!parsed.client_email || !parsed.private_key) {
      throw new OctoError('Format JSON Service Account tidak valid (client_email / private_key kosong).', {
        code: 'CONFIG_ERROR',
      });
    }

    this.cachedCreds = {
      client_email: parsed.client_email,
      private_key: parsed.private_key,
      token_uri: parsed.token_uri,
    };
    return this.cachedCreds;
  }
}
