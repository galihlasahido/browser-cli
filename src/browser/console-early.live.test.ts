import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const chrome = process.env.AGENTS_TEST_CHROME;

test.skipIf(!chrome)('console and errors report what the page logged before the first console call', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'browser-console-early-'));
  try {
    const child = Bun.spawn([process.execPath, join(import.meta.dir, 'testdata/console-early-live.ts'), chrome!], {
      env: { ...process.env, AGENTS_HOME: directory, AGENTS_HISTORY_DIR: join(directory, '.history') },
      stdout: 'pipe', stderr: 'pipe',
    });
    const [code, output, error] = await Promise.all([
      child.exited, new Response(child.stdout).text(), new Response(child.stderr).text(),
    ]);
    expect(error).toBe('');
    expect(code).toBe(0);
    expect(JSON.parse(output)).toEqual({
      logs: ['logged before capture'],
      errors: ['Error: thrown before capture'],
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}, 30_000);
