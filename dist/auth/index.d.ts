import type { OctoConfig } from '../config.ts';
import type { AuthStatus, TokenProvider } from './types.ts';
export declare class DemoTokenProvider implements TokenProvider {
    readonly strategy: "demo";
    getAccessToken(): Promise<string>;
    getStatus(): Promise<AuthStatus>;
}
export declare class StaticTokenProvider implements TokenProvider {
    readonly strategy: "access-token";
    private readonly accessToken;
    constructor(accessToken: string);
    getAccessToken(): Promise<string>;
    getStatus(): Promise<AuthStatus>;
}
export declare class UnconfiguredTokenProvider implements TokenProvider {
    readonly strategy: "unconfigured";
    getAccessToken(): Promise<string>;
    getStatus(): Promise<AuthStatus>;
}
/**
 * Memilih provider autentikasi paling sesuai berdasarkan konfigurasi aktif.
 */
export declare function createTokenProvider(config: OctoConfig, fetchImpl?: typeof fetch): TokenProvider;
export { OAuth2TokenProvider, createPkcePair } from './oauth2.ts';
export { ServiceAccountTokenProvider, createServiceAccountJwt } from './service-account.ts';
export { TokenStore } from './token-store.ts';
export type { AuthStatus, AuthStrategy, StoredOAuthTokens, TokenProvider } from './types.ts';
//# sourceMappingURL=index.d.ts.map