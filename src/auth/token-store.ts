import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { StoredOAuthTokens } from './types.ts';

/**
 * Mengelola penyimpanan token OAuth 2.0 di file lokal.
 */
export class TokenStore {
  readonly filePath: string;

  constructor(filePath = '.octo-tokens.json') {
    this.filePath = resolve(process.cwd(), filePath);
  }

  async load(): Promise<StoredOAuthTokens | null> {
    if (!existsSync(this.filePath)) {
      return null;
    }

    const raw = await readFile(this.filePath, 'utf8');
    if (!raw.trim()) {
      return null;
    }

    return JSON.parse(raw) as StoredOAuthTokens;
  }

  async save(tokens: StoredOAuthTokens): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(tokens, null, 2) + '\n', {
      encoding: 'utf8',
      mode: 0o600,
    });
  }

  async clear(): Promise<void> {
    if (existsSync(this.filePath)) {
      await rm(this.filePath, { force: true });
    }
  }
}
