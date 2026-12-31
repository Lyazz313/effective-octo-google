import type { StoredOAuthTokens } from './types.ts';
/**
 * Mengelola penyimpanan token OAuth 2.0 di file lokal.
 */
export declare class TokenStore {
    readonly filePath: string;
    constructor(filePath?: string);
    load(): Promise<StoredOAuthTokens | null>;
    save(tokens: StoredOAuthTokens): Promise<void>;
    clear(): Promise<void>;
}
//# sourceMappingURL=token-store.d.ts.map