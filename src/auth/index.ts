import type { OctoConfig } from '../config.ts';
import { OctoError } from '../errors.ts';
import { OAuth2TokenProvider } from './oauth2.ts';
import { ServiceAccountTokenProvider } from './service-account.ts';
import { TokenStore } from './token-store.ts';
import type { AuthStatus, TokenProvider } from './types.ts';

export class DemoTokenProvider implements TokenProvider {
  readonly strategy = 'demo' as const;

  async getAccessToken(): Promise<string> {
    return 'demo-octo-access-token';
  }

  async getStatus(): Promise<AuthStatus> {
    return {
      authenticated: true,
      strategy: 'demo',
      details: 'Mode demo aktif (menggunakan simulator Google Workspace lokal tanpa kredensial cloud)',
    };
  }
}

export class StaticTokenProvider implements TokenProvider {
  readonly strategy = 'access-token' as const;
  private readonly accessToken: string;

  constructor(accessToken: string) {
    this.accessToken = accessToken;
  }

  async getAccessToken(): Promise<string> {
    return this.accessToken;
  }

  async getStatus(): Promise<AuthStatus> {
    return {
      authenticated: true,
      strategy: 'access-token',
      details: 'Menggunakan GOOGLE_ACCESS_TOKEN langsung dari environment/konfigurasi',
    };
  }
}

export class UnconfiguredTokenProvider implements TokenProvider {
  readonly strategy = 'unconfigured' as const;

  async getAccessToken(): Promise<string> {
    throw new OctoError('Kredensial Google Workspace belum dikonfigurasi.', {
      code: 'AUTH_REQUIRED',
      hint: 'Isi GOOGLE_CLIENT_ID / GOOGLE_SERVICE_ACCOUNT_KEY_PATH / GOOGLE_ACCESS_TOKEN di .env, atau gunakan flag `--demo`.',
    });
  }

  async getStatus(): Promise<AuthStatus> {
    return {
      authenticated: false,
      strategy: 'unconfigured',
      details: 'Belum ada kredensial Google Workspace yang dikonfigurasi.',
    };
  }
}

/**
 * Memilih provider autentikasi paling sesuai berdasarkan konfigurasi aktif.
 */
export function createTokenProvider(config: OctoConfig, fetchImpl: typeof fetch = fetch): TokenProvider {
  if (config.mode === 'demo') {
    return new DemoTokenProvider();
  }

  if (config.accessToken) {
    return new StaticTokenProvider(config.accessToken);
  }

  if (config.serviceAccountKeyPath) {
    return new ServiceAccountTokenProvider({
      keyPath: config.serviceAccountKeyPath,
      scopes: config.scopes,
      impersonateEmail: config.impersonateEmail,
      fetchImpl,
    });
  }

  if (config.clientId) {
    return new OAuth2TokenProvider({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      redirectUri: config.redirectUri,
      scopes: config.scopes,
      refreshToken: config.refreshToken,
      tokenStore: new TokenStore(config.tokenPath),
      fetchImpl,
    });
  }

  return new UnconfiguredTokenProvider();
}

export { OAuth2TokenProvider, createPkcePair } from './oauth2.ts';
export { ServiceAccountTokenProvider, createServiceAccountJwt } from './service-account.ts';
export { TokenStore } from './token-store.ts';
export type { AuthStatus, AuthStrategy, StoredOAuthTokens, TokenProvider } from './types.ts';
