import type { AuthStatus, TokenProvider } from './types.ts';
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
/**
 * Membuat signed JWT assertion (RS256) untuk alur Service Account Google.
 */
export declare function createServiceAccountJwt(params: {
    clientEmail: string;
    privateKey: string;
    scopes: string[];
    tokenUri?: string;
    impersonateEmail?: string;
    nowSeconds?: number;
}): string;
/**
 * Provider autentikasi Google Service Account berbasis JWT RS256 (tanpa dependensi eksternal).
 */
export declare class ServiceAccountTokenProvider implements TokenProvider {
    readonly strategy: "service-account";
    private readonly keyPath;
    private readonly scopes;
    private readonly impersonateEmail;
    private readonly fetchImpl;
    private cachedToken;
    private cachedCreds;
    constructor(options: ServiceAccountOptions);
    getAccessToken(): Promise<string>;
    getStatus(): Promise<AuthStatus>;
    private loadCredentials;
}
//# sourceMappingURL=service-account.d.ts.map