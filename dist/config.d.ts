export type OctoMode = 'live' | 'demo';
export interface OctoConfig {
    mode: OctoMode;
    clientId: string | undefined;
    clientSecret: string | undefined;
    redirectUri: string;
    refreshToken: string | undefined;
    accessToken: string | undefined;
    serviceAccountKeyPath: string | undefined;
    impersonateEmail: string | undefined;
    tokenPath: string;
    timeoutMs: number;
    scopes: string[];
}
export declare const DEFAULT_WORKSPACE_SCOPES: string[];
/**
 * Memuat file .env sederhana ke process.env tanpa menimpa variable yang sudah aktif.
 */
export declare function loadEnvFile(envPath?: string): void;
/**
 * Membaca konfigurasi Google Workspace dari environment variable dan optional overrides.
 */
export declare function loadConfig(overrides?: Partial<OctoConfig>): OctoConfig;
//# sourceMappingURL=config.d.ts.map