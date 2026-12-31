import { OctoError } from "../errors.js";
import { OAuth2TokenProvider } from "./oauth2.js";
import { ServiceAccountTokenProvider } from "./service-account.js";
import { TokenStore } from "./token-store.js";
export class DemoTokenProvider {
    strategy = 'demo';
    async getAccessToken() {
        return 'demo-octo-access-token';
    }
    async getStatus() {
        return {
            authenticated: true,
            strategy: 'demo',
            details: 'Mode demo aktif (menggunakan simulator Google Workspace lokal tanpa kredensial cloud)',
        };
    }
}
export class StaticTokenProvider {
    strategy = 'access-token';
    accessToken;
    constructor(accessToken) {
        this.accessToken = accessToken;
    }
    async getAccessToken() {
        return this.accessToken;
    }
    async getStatus() {
        return {
            authenticated: true,
            strategy: 'access-token',
            details: 'Menggunakan GOOGLE_ACCESS_TOKEN langsung dari environment/konfigurasi',
        };
    }
}
export class UnconfiguredTokenProvider {
    strategy = 'unconfigured';
    async getAccessToken() {
        throw new OctoError('Kredensial Google Workspace belum dikonfigurasi.', {
            code: 'AUTH_REQUIRED',
            hint: 'Isi GOOGLE_CLIENT_ID / GOOGLE_SERVICE_ACCOUNT_KEY_PATH / GOOGLE_ACCESS_TOKEN di .env, atau gunakan flag `--demo`.',
        });
    }
    async getStatus() {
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
export function createTokenProvider(config, fetchImpl = fetch) {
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
export { OAuth2TokenProvider, createPkcePair } from "./oauth2.js";
export { ServiceAccountTokenProvider, createServiceAccountJwt } from "./service-account.js";
export { TokenStore } from "./token-store.js";
//# sourceMappingURL=index.js.map