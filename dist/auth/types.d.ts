export type AuthStrategy = 'demo' | 'access-token' | 'service-account' | 'oauth2' | 'unconfigured';
export interface StoredOAuthTokens {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
    tokenType?: string;
    scope?: string;
}
export interface AuthStatus {
    authenticated: boolean;
    strategy: AuthStrategy;
    details: string;
    expiresAt?: number;
}
export interface TokenProvider {
    readonly strategy: AuthStrategy;
    getAccessToken(): Promise<string>;
    getStatus(): Promise<AuthStatus>;
}
//# sourceMappingURL=types.d.ts.map