import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { OctoError } from '../errors.ts';
import type { TokenStore } from './token-store.ts';
import type { AuthStatus, StoredOAuthTokens, TokenProvider } from './types.ts';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';

export interface OAuth2ClientOptions {
  clientId: string;
  clientSecret?: string;
  redirectUri: string;
  scopes: string[];
  refreshToken?: string;
  tokenStore: TokenStore;
  fetchImpl?: typeof fetch;
}

export interface PkcePair {
  codeVerifier: string;
  codeChallenge: string;
  state: string;
}

interface GoogleTokenResponse {
  access_token: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

export function createPkcePair(): PkcePair {
  const codeVerifier = randomBytes(32).toString('base64url');
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
  const state = randomBytes(16).toString('hex');
  return { codeVerifier, codeChallenge, state };
}

/**
 * Provider autentikasi OAuth 2.0 (Authorization Code + PKCE + Auto Refresh).
 */
export class OAuth2TokenProvider implements TokenProvider {
  readonly strategy = 'oauth2' as const;
  private readonly clientId: string;
  private readonly clientSecret: string | undefined;
  private readonly redirectUri: string;
  private readonly scopes: string[];
  private readonly configuredRefreshToken: string | undefined;
  private readonly tokenStore: TokenStore;
  private readonly fetchImpl: typeof fetch;
  private cached: StoredOAuthTokens | null = null;

  constructor(options: OAuth2ClientOptions) {
    this.clientId = options.clientId;
    this.clientSecret = options.clientSecret;
    this.redirectUri = options.redirectUri;
    this.scopes = options.scopes;
    this.configuredRefreshToken = options.refreshToken;
    this.tokenStore = options.tokenStore;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  buildAuthorizationUrl(pkce: PkcePair): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: this.scopes.join(' '),
      access_type: 'offline',
      prompt: 'consent',
      code_challenge: pkce.codeChallenge,
      code_challenge_method: 'S256',
      state: pkce.state,
    });
    return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
  }

  async exchangeAuthorizationCode(code: string, codeVerifier?: string): Promise<StoredOAuthTokens> {
    const body = new URLSearchParams({
      code,
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      grant_type: 'authorization_code',
    });
    if (this.clientSecret) {
      body.set('client_secret', this.clientSecret);
    }
    if (codeVerifier) {
      body.set('code_verifier', codeVerifier);
    }

    const tokenData = await this.postTokenRequest(body);
    const saved: StoredOAuthTokens = {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token ?? this.configuredRefreshToken,
      expiresAt: Date.now() + (tokenData.expires_in ?? 3600) * 1000,
      tokenType: tokenData.token_type ?? 'Bearer',
      scope: tokenData.scope,
    };

    this.cached = saved;
    await this.tokenStore.save(saved);
    return saved;
  }

  async refreshAccessToken(refreshToken: string): Promise<StoredOAuthTokens> {
    const body = new URLSearchParams({
      client_id: this.clientId,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    });
    if (this.clientSecret) {
      body.set('client_secret', this.clientSecret);
    }

    const tokenData = await this.postTokenRequest(body);
    const existing = this.cached ?? (await this.tokenStore.load());
    const updated: StoredOAuthTokens = {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token ?? refreshToken ?? existing?.refreshToken,
      expiresAt: Date.now() + (tokenData.expires_in ?? 3600) * 1000,
      tokenType: tokenData.token_type ?? 'Bearer',
      scope: tokenData.scope ?? existing?.scope,
    };

    this.cached = updated;
    await this.tokenStore.save(updated);
    return updated;
  }

  async loginInteractive(timeoutMs = 120_000): Promise<{
    authUrl: string;
    waitForCallback: () => Promise<StoredOAuthTokens>;
  }> {
    const pkce = createPkcePair();
    const authUrl = this.buildAuthorizationUrl(pkce);
    const redirect = new URL(this.redirectUri);
    const port = Number(redirect.port || (redirect.protocol === 'https:' ? 443 : 80));
    const hostname = redirect.hostname || '127.0.0.1';
    const expectedPath = redirect.pathname || '/oauth2callback';

    const waitForCallback = (): Promise<StoredOAuthTokens> =>
      new Promise((resolvePromise, rejectPromise) => {
        const server = createServer((req, res) => {
          const reqUrl = new URL(req.url ?? '/', `http://${hostname}:${port}`);
          if (reqUrl.pathname !== expectedPath) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Not found');
            return;
          }

          const errParam = reqUrl.searchParams.get('error');
          const code = reqUrl.searchParams.get('code');
          const state = reqUrl.searchParams.get('state');

          if (errParam) {
            res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(`<h3>Autentikasi dibatalkan: ${errParam}</h3>`);
            cleanup();
            rejectPromise(
              new OctoError(`OAuth2 login gagal: ${errParam}`, {
                code: 'AUTH_FAILED',
              }),
            );
            return;
          }

          if (!code || state !== pkce.state) {
            res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end('<h3>Parameter state atau code tidak valid.</h3>');
            cleanup();
            rejectPromise(
              new OctoError('Callback OAuth2 tidak valid (state mismatch atau code kosong).', {
                code: 'AUTH_FAILED',
              }),
            );
            return;
          }

          void this.exchangeAuthorizationCode(code, pkce.codeVerifier)
            .then((tokens) => {
              res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
              res.end(
                '<h2>effective-google-octo</h2><p>Autentikasi Google Workspace berhasil! Anda dapat menutup tab ini dan kembali ke terminal.</p>',
              );
              cleanup();
              resolvePromise(tokens);
            })
            .catch((error: unknown) => {
              res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
              res.end('<h3>Gagal menukar authorization code menjadi token.</h3>');
              cleanup();
              rejectPromise(error);
            });
        });

        const timer = setTimeout(() => {
          cleanup();
          rejectPromise(
            new OctoError('Waktu tunggu login OAuth2 habis. Silakan ulangi kembali.', {
              code: 'AUTH_FAILED',
            }),
          );
        }, timeoutMs);

        const cleanup = () => {
          clearTimeout(timer);
          server.close();
        };

        server.on('error', (err) => {
          cleanup();
          rejectPromise(
            new OctoError(`Gagal menjalankan callback server di ${hostname}:${port}: ${err.message}`, {
              code: 'AUTH_FAILED',
              cause: err,
            }),
          );
        });

        server.listen(port, hostname);
      });

    return { authUrl, waitForCallback };
  }

  async getAccessToken(): Promise<string> {
    const stored = this.cached ?? (await this.tokenStore.load());
    this.cached = stored;

    if (stored?.accessToken && stored.expiresAt && stored.expiresAt > Date.now() + 60_000) {
      return stored.accessToken;
    }

    const refreshToken = this.configuredRefreshToken ?? stored?.refreshToken;
    if (refreshToken) {
      const refreshed = await this.refreshAccessToken(refreshToken);
      if (refreshed.accessToken) {
        return refreshed.accessToken;
      }
    }

    throw new OctoError('Token OAuth2 tidak tersedia atau sudah kedaluwarsa.', {
      code: 'AUTH_REQUIRED',
      hint: 'Jalankan `octo auth login` untuk login interaktif, isi GOOGLE_REFRESH_TOKEN, atau gunakan `--demo`.',
    });
  }

  async getStatus(): Promise<AuthStatus> {
    const stored = this.cached ?? (await this.tokenStore.load());
    const hasRefresh = Boolean(this.configuredRefreshToken ?? stored?.refreshToken);
    const hasValidAccess = Boolean(
      stored?.accessToken && stored.expiresAt && stored.expiresAt > Date.now() + 60_000,
    );

    if (hasValidAccess) {
      return {
        authenticated: true,
        strategy: 'oauth2',
        details: `OAuth2 aktif (token tersimpan di ${this.tokenStore.filePath})`,
        expiresAt: stored?.expiresAt,
      };
    }

    if (hasRefresh) {
      return {
        authenticated: true,
        strategy: 'oauth2',
        details: 'OAuth2 siap (memiliki refresh token untuk perpanjangan otomatis)',
      };
    }

    return {
      authenticated: false,
      strategy: 'oauth2',
      details: 'Client ID terkonfigurasi, tetapi belum ada token aktif. Jalankan `octo auth login`.',
    };
  }

  private async postTokenRequest(body: URLSearchParams): Promise<GoogleTokenResponse> {
    const response = await this.fetchImpl(GOOGLE_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const payload = (await response.json()) as GoogleTokenResponse;
    if (!response.ok || payload.error || !payload.access_token) {
      throw new OctoError(
        `Gagal meminta token OAuth2: ${payload.error_description ?? payload.error ?? response.statusText}`,
        {
          code: 'AUTH_FAILED',
          statusCode: response.status,
          endpoint: GOOGLE_TOKEN_ENDPOINT,
          details: payload,
        },
      );
    }

    return payload;
  }
}
