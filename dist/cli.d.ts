#!/usr/bin/env node
import type { WorkspaceClient } from './client.ts';
export interface CliIo {
    stdout: (line: string) => void;
    stderr: (line: string) => void;
}
/**
 * Menjalankan perintah CLI effective-google-octo secara terisolasi dan testable.
 */
export declare function runCli(argv: string[], io?: CliIo, clientOverride?: WorkspaceClient): Promise<number>;
//# sourceMappingURL=cli.d.ts.map