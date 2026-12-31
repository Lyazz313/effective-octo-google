import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  OAuth2TokenProvider,
  ServiceAccountTokenProvider,
  TokenStore,
  createPkcePair,
  createServiceAccountJwt,
  createTokenProvider,
} from '../src/auth/index.ts';
import { loadConfig, loadEnvFile } from '../src/config.ts';

test('loadEnvFile dan loadConfig membaca konfigurasi secara aman', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'octo-env-'));
  const envFile = join(dir, '.env');
  const prevMode = process.env['OCTO_MODE'];
  const prevClientId = process.env['GOOGLE_CLIENT_ID'];

  try {
    delete process.env['OCTO_MODE'];
    delete process.env['GOOGLE_CLIENT_ID'];

    await writeFile(
      envFile,
      '# Komentar\nOCTO_MODE=demo\nGOOGLE_CLIENT_ID="test-client-123"\n',
      'utf8',
    );
    loadEnvFile(envFile);

    const cfg = loadConfig();
    assert.equal(cfg.mode, 'demo');
    assert.equal(cfg.clientId, 'test-client-123');
    assert.equal(cfg.redirectUri, 'http://127.0.0.1:8787/oauth2callback');
  } finally {
    if (prevMode === undefined) delete process.env['OCTO_MODE'];
    else process.env['OCTO_MODE'] = prevMode;
    if (prevClientId === undefined) delete process.env['GOOGLE_CLIENT_ID'];
    else process.env['GOOGLE_CLIENT_ID'] = prevClientId;
    await rm(dir, { recursive: true, force: true });
  }
});

test('TokenStore menyimpan, memuat, dan menghapus token lokal', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'octo-store-'));
  const store = new TokenStore(join(dir, 'tokens.json'));

  try {
    assert.equal(await store.load(), null);
    await store.save({
      accessToken: 'abc',
      refreshToken: 'ref',
      expiresAt: 9999999999999,
    });
    const loaded = await store.load();
    assert.equal(loaded?.accessToken, 'abc');
    assert.equal(loaded?.refreshToken, 'ref');

    await store.clear();
    assert.equal(await store.load(), null);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('OAuth2TokenProvider membuat URL PKCE dan melakukan exchange/refresh token', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'octo-oauth-'));
  const store = new TokenStore(join(dir, 'tokens.json'));
  let fetchCalls = 0;

  const mockFetch = (async () => {
    fetchCalls += 1;
    if (fetchCalls === 1) {
      return new Response(
        JSON.stringify({
          access_token: 'access-1',
          refresh_token: 'refresh-1',
          expires_in: 10,
          token_type: 'Bearer',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(
      JSON.stringify({
        access_token: 'access-2',
        expires_in: 3600,
        token_type: 'Bearer',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as unknown as typeof fetch;

  try {
    const provider = new OAuth2TokenProvider({
      clientId: 'client-id-1',
      clientSecret: 'secret-1',
      redirectUri: 'http://127.0.0.1:8787/oauth2callback',
      scopes: ['https://www.googleapis.com/auth/drive'],
      tokenStore: store,
      fetchImpl: mockFetch,
    });

    const pkce = createPkcePair();
    const url = new URL(provider.buildAuthorizationUrl(pkce));
    assert.equal(url.searchParams.get('client_id'), 'client-id-1');
    assert.equal(url.searchParams.get('code_challenge'), pkce.codeChallenge);
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256');

    await provider.exchangeAuthorizationCode('auth-code-xyz', pkce.codeVerifier);
    // expires_in=10s < 60s buffer, sehingga getAccessToken memicu refresh otomatis
    const nextToken = await provider.getAccessToken();
    assert.equal(nextToken, 'access-2');
    assert.equal(fetchCalls, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('ServiceAccount JWT assertion valid RS256 dan bertukar access token', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  const jwt = createServiceAccountJwt({
    clientEmail: 'bot@demo.iam.gserviceaccount.com',
    privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    impersonateEmail: 'admin@demo.id',
    nowSeconds: 1_700_000_000,
  });

  const parts = jwt.split('.');
  assert.equal(parts.length, 3);
  const [encodedHeader, encodedPayload, encodedSig] = parts;
  assert.ok(encodedHeader && encodedPayload && encodedSig);

  const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
    iss: string;
    sub: string;
    exp: number;
    iat: number;
  };
  assert.equal(payload.iss, 'bot@demo.iam.gserviceaccount.com');
  assert.equal(payload.sub, 'admin@demo.id');
  assert.equal(payload.exp - payload.iat, 3600);

  const verifier = createVerify('RSA-SHA256');
  verifier.update(`${encodedHeader}.${encodedPayload}`);
  verifier.end();
  assert.equal(verifier.verify(publicKey, Buffer.from(encodedSig, 'base64url')), true);

  const dir = await mkdtemp(join(tmpdir(), 'octo-sa-'));
  const keyFile = join(dir, 'sa.json');
  try {
    await writeFile(
      keyFile,
      JSON.stringify({
        client_email: 'bot@demo.iam.gserviceaccount.com',
        private_key: privateKey,
      }),
      'utf8',
    );

    const provider = new ServiceAccountTokenProvider({
      keyPath: keyFile,
      scopes: ['https://www.googleapis.com/auth/drive'],
      fetchImpl: (async () =>
        new Response(JSON.stringify({ access_token: 'sa-token-999', expires_in: 3600 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })) as unknown as typeof fetch,
    });

    const token = await provider.getAccessToken();
    assert.equal(token, 'sa-token-999');

    const cfg = loadConfig({ mode: 'live', serviceAccountKeyPath: keyFile });
    const resolved = createTokenProvider(cfg);
    assert.equal(resolved.strategy, 'service-account');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
