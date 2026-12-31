import type { TokenStore } from './token-store.ts';
import type { AuthStatus, StoredOAuthTokens, TokenProvider } from './types.ts';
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
export declare function createPkcePair(): PkcePair;
/**
 * Provider autentikasi OAuth 2.0 (Authorization Code + PKCE + Auto Refresh).
 */
export declare class OAuth2TokenProvider implements TokenProvider {
    readonly strategy: "oauth2";
    private readonly clientId;
    private readonly clientSecret;
    private readonly redirectUri;
    private readonly scopes;
    private readonly configuredRefreshToken;
    private readonly tokenStore;
    private readonly fetchImpl;
    private cached;
    constructor(options: OAuth2ClientOptions);
    buildAuthorizationUrl(pkce: PkcePair): string;
    exchangeAuthorizationCode(code: string, codeVerifier?: string): Promise<StoredOAuthTokens>;
    refreshAccessToken(refreshToken: string): Promise<StoredOAuthTokens>;
    loginInteractive(timeoutMs?: number): Promise<{
        authUrl: string;
        waitForCallback: () => Promise<StoredOAuthTokens>;
    }>;
    getAccessToken(): Promise<string>;
    getStatus(): Promise<AuthStatus>;
    private postTokenRequest;
}
//# sourceMappingURL=oauth2.d.ts.map